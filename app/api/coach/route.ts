import { NextResponse } from "next/server";

export const runtime = "nodejs";

type CoachRequest = {
  persona?: string;
  goal?: string;
  level?: string;
  provider?: string;
  apiKey?: string;
  model?: string;
};

type CoachResponse = {
  question: string;
  steps: string[];
  checklist: string[];
  nextMission: string;
  model: string;
  warning?: string;
};

const fallbackModel = "claude-sonnet-4-5";
const fallbackModels = {
  none: "local-coach",
  anthropic: "claude-sonnet-4-5",
  openai: "gpt-4o-mini",
  gemini: "gemini-1.5-flash"
};

function normalizeText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 240) : fallback;
}

function localCoach(persona: string, goal: string, level: string): CoachResponse {
  const intro =
    level === "처음"
      ? "AI가 처음이라도 따라 할 수 있게"
      : "이미 알고 있는 내용을 더 실용적으로 쓰도록";

  return {
    question: `${intro} 도와줘. 나는 ${persona}이고, 지금 목표는 "${goal}"이야. 오늘 바로 실행할 수 있는 방법을 3단계로 알려주고, 내가 AI에게 다시 물어볼 추가 질문 2개도 추천해줘.`,
    steps: [
      "내 상황을 한 문장으로 설명하고 AI에게 붙여넣기",
      "AI 답변에서 오늘 할 일 1개만 고르기",
      "결과가 애매하면 '더 쉽게, 표로, 예시와 함께'라고 다시 요청하기"
    ],
    checklist: ["내 상황을 적었다", "AI 질문을 복사했다", "답변에서 오늘 할 일 1개를 정했다"],
    nextMission: `${persona}에게 맞는 AI 질문을 한 번 더 만들어보기`,
    model: "local-coach",
    warning: "ANTHROPIC_API_KEY가 없어 내장 코치가 응답했습니다."
  };
}

function parseJson(text: string) {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1) {
    throw new Error("AI 응답에서 JSON을 찾지 못했습니다.");
  }

  return JSON.parse(cleaned.slice(start, end + 1)) as Omit<CoachResponse, "model">;
}

function getOutputText(payload: unknown) {
  const response = payload as {
    content?: Array<{ text?: string }>;
    output_text?: string;
  };

  if (response.output_text) {
    return response.output_text;
  }

  return response.content?.map((item) => item.text).filter(Boolean).join("\n") ?? "";
}

function getOpenAiText(payload: unknown) {
  const response = payload as {
    choices?: Array<{
      message?: {
        content?: string;
      };
    }>;
  };

  return response.choices?.[0]?.message?.content ?? "";
}

function getGeminiText(payload: unknown) {
  const response = payload as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
        }>;
      };
    }>;
  };

  return response.candidates?.[0]?.content?.parts?.map((part) => part.text).filter(Boolean).join("\n") ?? "";
}

function systemPrompt() {
  return [
    "당신은 한국어 AI 왕초보 학습 앱 '두잇AI'의 친절한 AI 코치입니다.",
    "사용자는 40~60대 자영업자, 직장인, 주부, 학생, 시니어, 유튜버, 소상공인일 수 있습니다.",
    "설명보다 실행을 우선합니다. 오늘 바로 복사해서 AI에게 물어볼 질문을 만들어야 합니다.",
    "전문 용어를 줄이고, 짧고 구체적인 한국어로 답합니다.",
    "반드시 JSON만 출력합니다.",
    "JSON 스키마: {\"question\":\"string\",\"steps\":[\"string\"],\"checklist\":[\"string\"],\"nextMission\":\"string\"}",
    "steps는 3개, checklist는 3개로 제한합니다."
  ].join("\n");
}

function userPrompt(persona: string, goal: string, level: string) {
  return [
    `사용자 유형: ${persona}`,
    `AI 숙련도: ${level}`,
    `오늘 해결하고 싶은 목표: ${goal}`,
    "",
    "요청:",
    "- 사용자가 그대로 복사해서 ChatGPT/Claude/Gemini에 붙여넣을 수 있는 첫 질문을 만들어주세요.",
    "- 질문 안에는 사용자 상황, 목표, 원하는 출력 형식이 포함되어야 합니다.",
    "- steps는 앱 안에서 사용자가 따라 할 실행 절차입니다.",
    "- checklist는 미션 완료 체크용 문장입니다.",
    "- nextMission은 다음에 이어서 할 짧은 미션입니다."
  ].join("\n");
}

export async function POST(request: Request) {
  const body = (await request.json()) as CoachRequest;
  const persona = normalizeText(body.persona, "AI 왕초보");
  const goal = normalizeText(body.goal, "AI에게 첫 질문하기");
  const level = normalizeText(body.level, "처음");
  const provider = normalizeText(body.provider, "none");
  const userApiKey = normalizeText(body.apiKey, "");
  const safeProvider = ["none", "anthropic", "openai", "gemini"].includes(provider) ? provider : "none";
  const apiKey =
    userApiKey ||
    (safeProvider === "anthropic"
      ? process.env.ANTHROPIC_API_KEY
      : safeProvider === "openai"
        ? process.env.OPENAI_API_KEY
        : safeProvider === "gemini"
          ? process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
          : "");
  const model = normalizeText(
    body.model,
    safeProvider === "anthropic"
      ? process.env.ANTHROPIC_MODEL || fallbackModels.anthropic
      : safeProvider === "openai"
        ? process.env.OPENAI_MODEL || fallbackModels.openai
        : safeProvider === "gemini"
          ? process.env.GEMINI_MODEL || fallbackModels.gemini
          : fallbackModels.none
  );

  if (safeProvider === "none" || !apiKey || apiKey.includes("your-api-key")) {
    return NextResponse.json(localCoach(persona, goal, level));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    let response: Response;
    let text = "";

    if (safeProvider === "openai") {
      response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt() },
            { role: "user", content: userPrompt(persona, goal, level) }
          ],
          temperature: 0.4
        })
      });
    } else if (safeProvider === "gemini") {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${systemPrompt()}\n\n${userPrompt(persona, goal, level)}` }]
              }
            ],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json"
            }
          })
        }
      );
    } else {
      response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          system: systemPrompt(),
          messages: [{ role: "user", content: userPrompt(persona, goal, level) }],
          max_tokens: 1200
        })
      });
    }

    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json({
        ...localCoach(persona, goal, level),
        warning: `AI 코치 호출 실패로 내장 코치가 응답했습니다: ${payload?.error?.message ?? payload?.error?.status ?? "API 오류"}`
      });
    }

    if (safeProvider === "openai") {
      text = getOpenAiText(payload);
    } else if (safeProvider === "gemini") {
      text = getGeminiText(payload);
    } else {
      text = getOutputText(payload);
    }

    const generated = parseJson(text);

    return NextResponse.json({
      question: generated.question || localCoach(persona, goal, level).question,
      steps: generated.steps?.slice(0, 3) || localCoach(persona, goal, level).steps,
      checklist: generated.checklist?.slice(0, 3) || localCoach(persona, goal, level).checklist,
      nextMission: generated.nextMission || localCoach(persona, goal, level).nextMission,
      model: `${safeProvider}:${model}`
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "알 수 없는 오류";

    return NextResponse.json({
      ...localCoach(persona, goal, level),
      warning: `AI 코치 호출 실패로 내장 코치가 응답했습니다: ${message}`
    });
  } finally {
    clearTimeout(timeout);
  }
}
