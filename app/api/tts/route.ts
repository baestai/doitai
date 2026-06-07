import { NextResponse } from "next/server";

export const runtime = "nodejs";

type TtsRequest = {
  text?: string;
  voiceId?: string;
  modelId?: string;
};

const fallbackText =
  "대본을 먼저 생성한 뒤 TTS를 실행하면 이 영역의 대사가 음성으로 변환됩니다.";

function cleanText(text: string) {
  return text
    .replace(/\[[^\]]+\]/g, "")
    .replace(/===.+?===/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4800);
}

export async function POST(request: Request) {
  const body = (await request.json()) as TtsRequest;
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = body.voiceId?.trim() || process.env.ELEVENLABS_VOICE_ID || "";
  const modelId = body.modelId?.trim() || process.env.ELEVENLABS_MODEL_ID || "eleven_v3";
  const input = cleanText(body.text || fallbackText);

  if (!input) {
    return NextResponse.json({ error: "TTS로 변환할 대본이 없습니다." }, { status: 400 });
  }

  if (!apiKey || apiKey.includes("your-api-key")) {
    return NextResponse.json(
      {
        error: "ELEVENLABS_API_KEY가 없어 음성 파일을 만들 수 없습니다. .env에 실제 키를 넣으면 ElevenLabs TTS가 활성화됩니다.",
        previewText: input
      },
      { status: 503 }
    );
  }

  if (!voiceId || voiceId.includes("your-voice-id")) {
    return NextResponse.json(
      {
        error: "ELEVENLABS_VOICE_ID가 없습니다. ElevenLabs Voice Library에서 사용할 voice_id를 넣어주세요.",
        previewText: input
      },
      { status: 503 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "xi-api-key": apiKey,
        Accept: "audio/mpeg",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: input,
        model_id: modelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.2,
          use_speaker_boost: true
        }
      })
    });

    if (!response.ok) {
      const message = await response.text();
      return NextResponse.json(
        {
          error: `ElevenLabs TTS 호출 실패: ${message}`,
          previewText: input
        },
        { status: response.status }
      );
    }

    const audio = await response.arrayBuffer();

    return new Response(audio, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Disposition": "attachment; filename=\"narration.mp3\"",
        "Cache-Control": "no-store",
        "X-TTS-Provider": "ElevenLabs",
        "X-TTS-Model": modelId,
        "X-TTS-Voice-Id": voiceId
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
    return NextResponse.json(
      {
        error: `ElevenLabs TTS 생성 중 오류가 발생했습니다: ${message}`,
        previewText: input
      },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
