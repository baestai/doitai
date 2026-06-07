import { NextResponse } from "next/server";

export const runtime = "nodejs";

type ScriptRequest = {
  topic?: string;
  genre?: string;
  videoMode?: string;
  aspectRatio?: string;
  style?: string;
};

type GeneratedScript = {
  script: string;
  titles: string[];
  description: string;
  tags: string[];
  scenes: Array<{
    title: string;
    narration: string;
    visualPromptKo: string;
    visualPromptEn: string;
    estimatedSeconds: number;
  }>;
};

const fallbackModel = "claude-sonnet-4-5";
const defaultInput: Required<ScriptRequest> = {
  topic: "여친과 월드컵을 즐기는 법",
  genre: "자유 주제",
  videoMode: "1인 나레이터",
  aspectRatio: "9:16",
  style: "실사 시네마틱"
};

function getOutputText(payload: unknown) {
  const response = payload as {
    content?: Array<{
      type?: string;
      text?: string;
    }>;
    output_text?: string;
    output?: Array<{
      content?: Array<{
        type?: string;
        text?: string;
      }>;
    }>;
  };

  if (response.output_text) {
    return response.output_text;
  }

  if (response.content?.length) {
    return response.content
      .map((content) => content.text)
      .filter(Boolean)
      .join("\n");
  }

  return (
    response.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text)
      .filter(Boolean)
      .join("\n") ?? ""
  );
}

function parseJson(text: string): GeneratedScript {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const jsonStart = cleaned.indexOf("{");
  const jsonEnd = cleaned.lastIndexOf("}");

  if (jsonStart === -1 || jsonEnd === -1) {
    throw new Error("AI 응답에서 JSON을 찾지 못했습니다.");
  }

  return JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)) as GeneratedScript;
}

function normalizeInput(body: ScriptRequest): Required<ScriptRequest> {
  return {
    topic: body.topic?.trim() || defaultInput.topic,
    genre: body.genre?.trim() || defaultInput.genre,
    videoMode: body.videoMode?.trim() || defaultInput.videoMode,
    aspectRatio: body.aspectRatio?.trim() || defaultInput.aspectRatio,
    style: body.style?.trim() || defaultInput.style
  };
}

function normalizeGenerated(generated: GeneratedScript, input: Required<ScriptRequest>): GeneratedScript {
  const scenes = generated.scenes?.length ? generated.scenes : localDraft(input).scenes;

  return {
    script: generated.script || localDraft(input).script,
    titles: generated.titles?.length ? generated.titles.slice(0, 5) : localDraft(input).titles,
    description: generated.description || localDraft(input).description,
    tags: generated.tags?.length ? generated.tags.slice(0, 15) : localDraft(input).tags,
    scenes: scenes.slice(0, 5).map((scene, index) => ({
      title: scene.title || `씬 ${index + 1}`,
      narration: scene.narration || `${input.topic}에서 꼭 확인할 핵심 포인트입니다.`,
      visualPromptKo: scene.visualPromptKo || `${input.style} 스타일의 한국어 정보성 유튜브 장면`,
      visualPromptEn:
        scene.visualPromptEn ||
        `A Korean YouTube explainer scene about ${input.topic}, ${input.style}, vertical short video, crisp lighting.`,
      estimatedSeconds: Math.min(Math.max(Math.round(scene.estimatedSeconds || 12), 7), 24)
    }))
  };
}

function localDraft(input: Required<ScriptRequest>): GeneratedScript {
  const topic = input.topic;
  const isRelationship = /여친|여자친구|남친|남자친구|연애|커플|데이트/.test(topic);
  const isSports = /월드컵|축구|야구|농구|스포츠|경기|응원/.test(topic);
  const hook = isRelationship
    ? `${topic}. 같이 보자고 해놓고 혼자 소리 지르면 그날 분위기 바로 끝납니다.`
    : `${topic}. 대부분은 시작부터 너무 평범하게 말해서 3초 안에 넘겨집니다.`;
  const point = isSports
    ? "경기 설명은 짧게, 리액션은 크게, 상대가 지루해하는 순간에는 바로 분위기를 바꿔야 합니다."
    : "핵심은 정보를 한꺼번에 쏟아내지 않고, 상대가 바로 따라 할 수 있는 순서로 보여주는 것입니다.";
  const action = isRelationship
    ? "응원팀을 강요하지 말고, 간식과 쉬는 타이밍을 같이 맞춰보세요. 같이 웃는 장면이 생기면 그게 진짜 하이라이트입니다."
    : "오늘 바로 적용할 수 있는 한 가지 행동으로 마무리하세요. 저장하고 다시 볼 이유를 만들어야 합니다.";
  const scenes = [
    {
      title: "씬 1. 3초 훅",
      narration: hook,
      visualPromptKo: `${input.style} 스타일, ${topic}을 주제로 한 3초 훅 장면, 표정이 살아 있는 한국 유튜브 쇼츠, 세로형 구도`,
      visualPromptEn: `A vertical Korean YouTube Shorts hook scene about "${topic}", expressive reaction, cinematic lighting, punch-in camera movement.`,
      estimatedSeconds: 12
    },
    {
      title: "씬 2. 핵심 포인트",
      narration: point,
      visualPromptKo: `${input.style} 스타일, ${topic}의 핵심 팁을 보여주는 상황극 장면, 자막과 리액션 중심`,
      visualPromptEn: `A Korean short-form explainer scene showing practical tips for "${topic}", subtitle-friendly framing, playful reaction shots.`,
      estimatedSeconds: 15
    },
    {
      title: "씬 3. 행동 제안",
      narration: action,
      visualPromptKo: `${input.style} 스타일, ${topic}을 즐겁게 실천하는 마지막 CTA 장면, 저장 유도 자막 공간`,
      visualPromptEn: `A closing CTA scene for a vertical Korean YouTube Short about "${topic}", warm fun mood, clear space for save/share text.`,
      estimatedSeconds: 14
    }
  ];

  return {
    script: scenes.map((scene) => `[${scene.title}]\n${scene.narration}`).join("\n\n"),
    titles: [
      `${topic}, 이거 모르면 분위기 깨집니다`,
      `${topic} 진짜 재밌게 즐기는 3가지`,
      `커플이 월드컵 볼 때 꼭 피해야 할 행동`,
      `${topic} 이렇게 하면 같이 웃습니다`,
      `경기보다 더 중요한 커플 응원법`
    ],
    description: [
      `${topic}을 짧고 재밌게 정리했습니다.`,
      "같이 보는 사람이 더 즐거워지는 포인트만 뽑았습니다.",
      "",
      "00:00 분위기 깨는 첫 실수",
      "00:12 같이 즐기는 핵심 포인트",
      "00:27 바로 써먹는 마무리 팁",
      "",
      "여러분은 월드컵 볼 때 어떤 스타일인가요?",
      "#월드컵 #축구 #커플 #연애 #유튜브쇼츠"
    ].join("\n"),
    tags: ["월드컵", "축구", "커플", "여자친구", "연애", "데이트", "응원", "쇼츠", "유튜브쇼츠", "상황극"],
    scenes
  };
}

function systemPrompt() {
  return [
    "당신은 한국어 유튜브 콘텐츠 자동화 스튜디오의 대본 작가입니다.",
    "타겟과 톤은 사용자가 입력한 영상 주제와 장르 자침을 최우선으로 따릅니다.",
    "주제가 연애, 스포츠, 예능, 일상, 리뷰, 정보성 중 무엇이든 해당 맥락에 맞게 작성합니다.",
    "특정 장르가 명시되지 않았으면 범용 쇼츠 시청자에게 맞춘 빠른 훅과 실용적인 전개를 사용합니다.",
    "대본은 말하는 글이어야 하며, 문장은 짧고 구어체로 작성합니다.",
    "개인 신상 정보, 실제 회사명, 과장된 의학·금융 보장은 넣지 않습니다.",
    "반드시 JSON만 출력합니다. 마크다운 설명은 금지합니다.",
    "JSON 스키마: {\"script\":\"string\",\"titles\":[\"string\"],\"description\":\"string\",\"tags\":[\"string\"],\"scenes\":[{\"title\":\"string\",\"narration\":\"string\",\"visualPromptKo\":\"string\",\"visualPromptEn\":\"string\",\"estimatedSeconds\":number}]}",
    "titles는 5개, tags는 10~15개, scenes는 3~5개를 생성합니다."
  ].join("\n");
}

function userPrompt(input: Required<ScriptRequest>) {
  return [
    `영상 주제: ${input.topic}`,
    `장르 자침: ${input.genre}`,
    `영상 모드: ${input.videoMode}`,
    `영상 비율: ${input.aspectRatio}`,
    `이미지 스타일: ${input.style}`,
    "",
    "생성 조건:",
    "- 첫 장면은 3초 안에 궁금증을 만드는 훅으로 시작",
    "- 씬별 narration은 바로 TTS에 넣을 수 있게 작성",
    "- visualPromptKo는 장면 이미지/영상 제작용 한국어 묘사",
    "- visualPromptEn은 이미지-to-video 모델용 영어 프롬프트",
    "- description은 유튜브 설명글 첫 2줄 + 목차 + 댓글 유도 질문 + 해시태그를 포함",
    "- 입력 주제와 무관한 건강검진, 복지, 시니어 예시는 절대 섞지 않기",
    "- 장르가 자유 주제라면 예능형 쇼츠처럼 가볍고 재밌게 작성"
  ].join("\n");
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL || fallbackModel;
  const body = (await request.json()) as ScriptRequest;
  const input = normalizeInput(body);

  if (!apiKey || apiKey.includes("your-api-key")) {
    return NextResponse.json({
      ...localDraft(input),
      model: "local-fallback",
      warning: "ANTHROPIC_API_KEY가 없어 로컬 초안 생성기로 진행했습니다."
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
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
        messages: [
          {
            role: "user",
            content: userPrompt(input)
          }
        ],
        max_tokens: 3500
      })
    });

    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json({
        ...localDraft(input),
        model: "local-fallback",
        warning: `Claude 호출 실패로 로컬 초안 생성기로 진행했습니다: ${payload?.error?.message ?? "Anthropic API 호출 실패"}`
      });
    }

    const text = getOutputText(payload);
    const generated = normalizeGenerated(parseJson(text), input);

    return NextResponse.json({
      ...generated,
      model
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({
      ...localDraft(input),
      model: "local-fallback",
      warning: `Claude 호출 실패로 로컬 초안 생성기로 진행했습니다: ${message}`
    });
  } finally {
    clearTimeout(timeout);
  }
}
