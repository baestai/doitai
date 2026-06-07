"use client";

import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  Copy,
  Flame,
  HeartHandshake,
  Home as HomeIcon,
  Loader2,
  MessageCircleQuestion,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Store,
  Trophy,
  Users,
  Wand2
} from "lucide-react";
import type { CSSProperties, FormEvent } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";

type PersonaId = "worker" | "owner" | "creator" | "student" | "home" | "senior";
type TabId = "home" | "missions" | "prompts" | "challenge" | "community";
type Difficulty = "easy" | "normal" | "hard";
type AiProvider = "none" | "anthropic" | "gemini" | "openai";

type Persona = {
  id: PersonaId;
  label: string;
  icon: typeof Briefcase;
  color: string;
  defaultGoal: string;
};

type Mission = {
  id: number;
  title: string;
  category: string;
  description: string;
  difficulty: Difficulty;
  minutes: number;
  xp: number;
};

type PromptCard = {
  title: string;
  tag: string;
  prompt: string;
  uses: string;
};

type CoachResult = {
  question: string;
  steps: string[];
  checklist: string[];
  nextMission: string;
  model: string;
  warning?: string;
};

type SavedPost = {
  id: string;
  text: string;
  createdAt: string;
};

const personas: Persona[] = [
  {
    id: "worker",
    label: "직장인",
    icon: Briefcase,
    color: "#2563eb",
    defaultGoal: "오늘 해야 할 업무를 우선순위대로 정리하고 30분 줄이기"
  },
  {
    id: "owner",
    label: "자영업자",
    icon: Store,
    color: "#f97316",
    defaultGoal: "우리 가게를 처음 보는 손님이 오고 싶게 홍보 문구 만들기"
  },
  {
    id: "creator",
    label: "유튜버",
    icon: Sparkles,
    color: "#7c3aed",
    defaultGoal: "영상 주제를 클릭하고 싶은 제목 10개로 바꾸기"
  },
  {
    id: "student",
    label: "학생",
    icon: BookOpen,
    color: "#16a34a",
    defaultGoal: "어려운 개념을 쉽게 설명받고 외우는 팁 만들기"
  },
  {
    id: "home",
    label: "생활/가정",
    icon: HeartHandshake,
    color: "#db2777",
    defaultGoal: "반복되는 생활 불편을 해결할 쉬운 방법 찾기"
  },
  {
    id: "senior",
    label: "시니어",
    icon: Users,
    color: "#0f766e",
    defaultGoal: "AI 사용법을 아주 쉬운 말로 단계별로 배우기"
  }
];

const missions: Mission[] = [
  {
    id: 1,
    title: "AI 코치에게 첫 질문 만들기",
    category: "첫걸음",
    description: "내 상황과 목표를 입력하고 맞춤 질문을 생성합니다.",
    difficulty: "easy",
    minutes: 3,
    xp: 20
  },
  {
    id: 2,
    title: "질문 복사해서 AI에 붙여넣기",
    category: "실행",
    description: "생성된 질문을 ChatGPT, Claude, Gemini 중 하나에 붙여넣습니다.",
    difficulty: "easy",
    minutes: 5,
    xp: 30
  },
  {
    id: 3,
    title: "답변을 표로 다시 정리하기",
    category: "업무",
    description: "AI 답변이 길면 표, 체크리스트, 오늘 할 일 1개로 줄입니다.",
    difficulty: "normal",
    minutes: 7,
    xp: 45
  },
  {
    id: 4,
    title: "오늘 해낸 일 기록하기",
    category: "습관",
    description: "커뮤니티 탭에 오늘 AI로 해결한 일을 한 줄로 남깁니다.",
    difficulty: "easy",
    minutes: 4,
    xp: 25
  },
  {
    id: 5,
    title: "내 일에 맞는 추가 질문 만들기",
    category: "심화",
    description: "AI 답변에서 부족한 부분을 골라 추가 질문을 만듭니다.",
    difficulty: "normal",
    minutes: 8,
    xp: 50
  },
  {
    id: 6,
    title: "7일 AI 습관 완주하기",
    category: "챌린지",
    description: "매일 하나씩 AI 질문을 완료하고 연속 학습을 유지합니다.",
    difficulty: "hard",
    minutes: 10,
    xp: 80
  }
];

const prompts: PromptCard[] = [
  {
    title: "업무를 30분 줄이는 질문",
    tag: "직장",
    uses: "18,240",
    prompt: "내가 오늘 해야 할 일을 중요도와 예상 시간 기준으로 정리해줘. 30분 안에 끝낼 수 있는 순서로 알려줘."
  },
  {
    title: "가게 홍보 문구 만들기",
    tag: "장사",
    uses: "9,870",
    prompt: "우리 가게의 장점은 [장점]이야. 처음 보는 손님이 믿고 방문하고 싶게 홍보 문구 5개를 만들어줘."
  },
  {
    title: "어려운 말 쉽게 바꾸기",
    tag: "생활",
    uses: "22,104",
    prompt: "아래 내용을 초등학생도 이해할 수 있게 쉬운 말로 바꿔줘. 예시도 하나 넣어줘. 내용: [붙여넣기]"
  },
  {
    title: "유튜브 제목 10개",
    tag: "콘텐츠",
    uses: "14,621",
    prompt: "이 영상 주제를 사람들이 클릭하고 싶게 제목 10개로 바꿔줘. 과장은 줄이고 궁금증은 살려줘. 주제: [주제]"
  }
];

const seedPosts = [
  { id: "seed-1", text: "메일 초안 미션으로 답장 시간이 확 줄었어요.", createdAt: "오늘" },
  { id: "seed-2", text: "가게 이벤트 문구를 AI랑 만들었더니 바로 쓸 수 있었습니다.", createdAt: "어제" },
  { id: "seed-3", text: "어려운 단어를 쉽게 풀어달라고 하니 AI가 덜 무서워졌어요.", createdAt: "2일 전" }
];

const weekDays = ["월", "화", "수", "목", "금", "토", "일"];
const levels = ["처음", "조금 써봄", "업무에 쓰고 싶음"];
const aiProviders = [
  {
    id: "none",
    label: "미사용",
    model: "local-coach",
    placeholder: "API 키 없이 내장 코치 사용",
    link: ""
  },
  {
    id: "anthropic",
    label: "Claude",
    model: "claude-sonnet-4-5",
    placeholder: "sk-ant-...",
    link: "https://console.anthropic.com/settings/keys"
  },
  {
    id: "gemini",
    label: "Gemini",
    model: "gemini-1.5-flash",
    placeholder: "Google AI Studio API 키",
    link: "https://aistudio.google.com/app/apikey"
  },
  {
    id: "openai",
    label: "ChatGPT",
    model: "gpt-4o-mini",
    placeholder: "sk-...",
    link: "https://platform.openai.com/api-keys"
  }
] satisfies Array<{ id: AiProvider; label: string; model: string; placeholder: string; link: string }>;
const tabs = [
  { id: "home", label: "홈", icon: HomeIcon },
  { id: "missions", label: "미션", icon: Trophy },
  { id: "prompts", label: "프롬프트", icon: Wand2 },
  { id: "challenge", label: "챌린지", icon: Flame },
  { id: "community", label: "기록", icon: Users }
] satisfies { id: TabId; label: string; icon: typeof HomeIcon }[];

const difficultyLabel: Record<Difficulty, string> = {
  easy: "쉬움",
  normal: "보통",
  hard: "도전"
};

const storageKeys = {
  persona: "duait-persona",
  goal: "duait-goal",
  level: "duait-level",
  completed: "duait-completed",
  coach: "duait-coach",
  posts: "duait-posts",
  streakDate: "duait-streak-date",
  apiProvider: "duait-api-provider",
  apiKey: "duait-api-key",
  model: "duait-api-model"
};

export default function Home() {
  const { data: session, status: authStatus } = useSession();
  const [tab, setTab] = useState<TabId>("home");
  const [personaId, setPersonaId] = useState<PersonaId>("worker");
  const [goal, setGoal] = useState(personas[0].defaultGoal);
  const [level, setLevel] = useState(levels[0]);
  const [coach, setCoach] = useState<CoachResult | null>(null);
  const [apiProvider, setApiProvider] = useState<AiProvider>("none");
  const [apiKey, setApiKey] = useState("");
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [model, setModel] = useState("local-coach");
  const [completed, setCompleted] = useState<number[]>([]);
  const [posts, setPosts] = useState<SavedPost[]>(seedPosts);
  const [postText, setPostText] = useState("");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState("");
  const [status, setStatus] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [ready, setReady] = useState(false);

  const profileId = session?.user?.email || "guest";
  const profileLabel = session?.user?.name || session?.user?.email || "게스트";
  const selectedProvider = aiProviders.find((provider) => provider.id === apiProvider) ?? aiProviders[0];
  const scopedKey = useCallback((key: string) => `${key}:${profileId}`, [profileId]);
  const providerKey = useCallback(
    (key: string, provider = apiProvider) => `${key}:${profileId}:${provider}`,
    [apiProvider, profileId]
  );
  const persona = personas.find((item) => item.id === personaId) ?? personas[0];
  const PersonaIcon = persona.icon;
  const earnedXp = missions
    .filter((mission) => completed.includes(mission.id))
    .reduce((sum, mission) => sum + mission.xp, 0);
  const progress = Math.min(Math.round((earnedXp / 250) * 100), 100);
  const streak = Math.min(completed.length + posts.filter((post) => !post.id.startsWith("seed")).length, 7);

  const filteredPrompts = useMemo(
    () =>
      prompts.filter(
        (prompt) =>
          prompt.title.includes(search) ||
          prompt.tag.includes(search) ||
          prompt.prompt.includes(search)
      ),
    [search]
  );

  useEffect(() => {
    setReady(false);
    const localScopedKey = (key: string) => `${key}:${profileId}`;
    const localProviderKey = (key: string, provider: AiProvider) => `${key}:${profileId}:${provider}`;
    const savedPersona = window.localStorage.getItem(localScopedKey(storageKeys.persona)) as PersonaId | null;
    const savedGoal = window.localStorage.getItem(localScopedKey(storageKeys.goal));
    const savedLevel = window.localStorage.getItem(localScopedKey(storageKeys.level));
    const savedCompleted = window.localStorage.getItem(localScopedKey(storageKeys.completed));
    const savedCoach = window.localStorage.getItem(localScopedKey(storageKeys.coach));
    const savedPosts = window.localStorage.getItem(localScopedKey(storageKeys.posts));
    const savedProvider = window.localStorage.getItem(localScopedKey(storageKeys.apiProvider)) as AiProvider | null;
    const nextProvider = savedProvider && aiProviders.some((item) => item.id === savedProvider) ? savedProvider : "none";
    const savedApiKey = window.localStorage.getItem(localProviderKey(storageKeys.apiKey, nextProvider));
    const savedModel = window.localStorage.getItem(localProviderKey(storageKeys.model, nextProvider));

    if (savedPersona && personas.some((item) => item.id === savedPersona)) {
      setPersonaId(savedPersona);
    }

    if (savedGoal) {
      setGoal(savedGoal);
    }

    if (savedLevel && levels.includes(savedLevel)) {
      setLevel(savedLevel);
    }

    if (savedCompleted) {
      try {
        const parsed = JSON.parse(savedCompleted) as number[];
        setCompleted(parsed.filter((item) => Number.isInteger(item)));
      } catch {
        window.localStorage.removeItem(localScopedKey(storageKeys.completed));
      }
    } else {
      setCompleted([]);
    }

    if (savedCoach) {
      try {
        setCoach(JSON.parse(savedCoach) as CoachResult);
      } catch {
        window.localStorage.removeItem(localScopedKey(storageKeys.coach));
      }
    } else {
      setCoach(null);
    }

    if (savedPosts) {
      try {
        const parsed = JSON.parse(savedPosts) as SavedPost[];
        setPosts([...parsed, ...seedPosts]);
      } catch {
        window.localStorage.removeItem(localScopedKey(storageKeys.posts));
      }
    } else {
      setPosts(seedPosts);
    }

    setApiProvider(nextProvider);
    if (savedApiKey) {
      setApiKey(savedApiKey);
      setApiKeyDraft(savedApiKey);
    } else {
      setApiKey("");
      setApiKeyDraft("");
    }

    setModel(savedModel || aiProviders.find((item) => item.id === nextProvider)?.model || "local-coach");

    setReady(true);
  }, [profileId]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    window.localStorage.setItem(scopedKey(storageKeys.persona), personaId);
    window.localStorage.setItem(scopedKey(storageKeys.goal), goal);
    window.localStorage.setItem(scopedKey(storageKeys.level), level);
    window.localStorage.setItem(scopedKey(storageKeys.completed), JSON.stringify(completed));
    window.localStorage.setItem(
      scopedKey(storageKeys.posts),
      JSON.stringify(posts.filter((post) => !post.id.startsWith("seed")))
    );
    window.localStorage.setItem(scopedKey(storageKeys.apiProvider), apiProvider);
    window.localStorage.setItem(providerKey(storageKeys.model), model);

    if (coach) {
      window.localStorage.setItem(scopedKey(storageKeys.coach), JSON.stringify(coach));
    }
  }, [apiProvider, coach, completed, goal, level, model, personaId, posts, profileId, providerKey, ready, scopedKey]);

  function selectPersona(id: PersonaId) {
    const nextPersona = personas.find((item) => item.id === id) ?? personas[0];
    setPersonaId(id);

    if (!goal.trim() || goal === persona.defaultGoal) {
      setGoal(nextPersona.defaultGoal);
    }
  }

  async function generateCoach(event?: FormEvent) {
    event?.preventDefault();
    setIsGenerating(true);
    setStatus("AI 코치가 맞춤 질문을 만들고 있습니다.");

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: persona.label,
          goal,
          level,
          provider: apiProvider,
          apiKey,
          model
        })
      });

      const data = (await response.json()) as CoachResult;

      if (!response.ok) {
        throw new Error("AI 코치 호출에 실패했습니다.");
      }

      setCoach(data);
      completeMission(1);
      setStatus(data.warning ?? `${data.model}로 맞춤 질문을 만들었습니다.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
      setStatus(message);
    } finally {
      setIsGenerating(false);
    }
  }

  function copyText(text: string, label: string) {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }

    setCopied(label);
    window.setTimeout(() => setCopied(""), 1800);
  }

  function completeMission(id: number) {
    setCompleted((items) => (items.includes(id) ? items : [...items, id]));
    window.localStorage.setItem(scopedKey(storageKeys.streakDate), new Date().toISOString().slice(0, 10));
  }

  function addPost() {
    const text = postText.trim();

    if (!text) {
      return;
    }

    setPosts((items) => [
      {
        id: crypto.randomUUID(),
        text,
        createdAt: "방금"
      },
      ...items
    ]);
    setPostText("");
    completeMission(4);
    setStatus("오늘의 AI 실행 기록을 저장했습니다.");
  }

  function resetApp() {
    Object.values(storageKeys).forEach((key) => window.localStorage.removeItem(scopedKey(key)));
    aiProviders.forEach((provider) => {
      window.localStorage.removeItem(providerKey(storageKeys.apiKey, provider.id));
      window.localStorage.removeItem(providerKey(storageKeys.model, provider.id));
    });
    setCompleted([]);
    setCoach(null);
    setPosts(seedPosts);
    setGoal(persona.defaultGoal);
    setLevel(levels[0]);
    setApiProvider("none");
    setApiKey("");
    setApiKeyDraft("");
    setModel("local-coach");
    setStatus("앱 데이터를 초기화했습니다.");
  }

  function saveApiKey() {
    const nextKey = apiKeyDraft.trim();
    setApiKey(nextKey);

    if (nextKey) {
      window.localStorage.setItem(providerKey(storageKeys.apiKey), nextKey);
      setStatus(`${selectedProvider.label} API 키를 ${profileLabel} 프로필에 저장했습니다.`);
      return;
    }

    window.localStorage.removeItem(providerKey(storageKeys.apiKey));
    setStatus(`${selectedProvider.label} API 키를 삭제했습니다.`);
  }

  function clearApiKey() {
    setApiKey("");
    setApiKeyDraft("");
    window.localStorage.removeItem(providerKey(storageKeys.apiKey));
    setStatus(`${selectedProvider.label} API 키를 삭제했습니다.`);
  }

  function changeProvider(provider: AiProvider) {
    const nextProvider = aiProviders.find((item) => item.id === provider) ?? aiProviders[0];
    const savedApiKey = window.localStorage.getItem(providerKey(storageKeys.apiKey, provider)) || "";
    const savedModel = window.localStorage.getItem(providerKey(storageKeys.model, provider)) || nextProvider.model;
    setApiProvider(provider);
    setApiKey(savedApiKey);
    setApiKeyDraft(savedApiKey);
    setModel(savedModel);
    setStatus(`${nextProvider.label} 모드로 변경했습니다.`);
  }

  return (
    <main className="duait-shell">
      <section className="phone-app" aria-label="두잇AI 실제 작동 앱">
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-mark">두</div>
            <div>
              <strong>두잇AI</strong>
              <span>하루 5분 AI 습관</span>
            </div>
          </div>
          <div className="xp-pill">
            <Star size={15} fill="currentColor" />
            {earnedXp.toLocaleString("ko-KR")} XP
          </div>
        </header>

        <div className="screen-scroll">
          {tab === "home" && (
            <>
              <section className="hero-card">
                <div className="hero-copy">
                  <span>실제 AI 코치</span>
                  <h1>목표를 입력하면 오늘 쓸 질문을 만들어드려요</h1>
                  <p>맞춤 질문, 실행 단계, 체크리스트가 저장됩니다.</p>
                </div>
                <button className="hero-play" onClick={() => void generateCoach()} disabled={isGenerating}>
                  {isGenerating ? <Loader2 className="spin" size={18} /> : <Play size={18} fill="currentColor" />}
                </button>
              </section>

              <section className="persona-panel">
                <div className="section-heading">
                  <h2>나는 어떤 상황인가요?</h2>
                  <span>{persona.label} 맞춤</span>
                </div>
                <div className="persona-grid">
                  {personas.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        className={`persona-card ${personaId === item.id ? "active" : ""}`}
                        key={item.id}
                        onClick={() => selectPersona(item.id)}
                        style={{ "--persona": item.color } as CSSProperties}
                      >
                        <Icon size={19} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="auth-panel">
                <div className="section-heading">
                  <h2>로그인 개인화</h2>
                  <span>{authStatus === "authenticated" ? "로그인됨" : "게스트"}</span>
                </div>
                {session?.user ? (
                  <div className="profile-row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {session.user.image ? <img src={session.user.image} alt="" /> : <div className="profile-fallback">나</div>}
                    <div>
                      <strong>{profileLabel}</strong>
                      <span>이 계정 전용 목표, 미션, API 키가 이 브라우저에 저장됩니다.</span>
                    </div>
                    <button type="button" onClick={() => void signOut()}>로그아웃</button>
                  </div>
                ) : (
                  <div className="login-actions">
                    <button type="button" onClick={() => void signIn("google")}>Google 로그인</button>
                    <button type="button" onClick={() => void signIn("kakao")}>카카오 로그인</button>
                  </div>
                )}
              </section>

              <form className="coach-form" onSubmit={generateCoach}>
                <label htmlFor="goal">오늘 AI로 해결하고 싶은 일</label>
                <textarea id="goal" value={goal} onChange={(event) => setGoal(event.target.value)} />
                <div className="level-chips">
                  {levels.map((item) => (
                    <button
                      className={level === item ? "active" : ""}
                      key={item}
                      type="button"
                      onClick={() => setLevel(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <button className="primary-action" type="submit" disabled={isGenerating}>
                  {isGenerating ? <Loader2 className="spin" size={17} /> : <Wand2 size={17} />}
                  맞춤 질문 생성
                </button>
              </form>

              <section className="api-key-panel">
                <div className="section-heading">
                  <h2>AI 제공자 선택</h2>
                  <span>{apiProvider === "none" ? "API 미사용" : `${selectedProvider.label} 사용`}</span>
                </div>
                <div className="provider-grid">
                  {aiProviders.map((provider) => (
                    <button
                      className={apiProvider === provider.id ? "active" : ""}
                      key={provider.id}
                      type="button"
                      onClick={() => changeProvider(provider.id)}
                    >
                      {provider.label}
                    </button>
                  ))}
                </div>
                {apiProvider !== "none" ? (
                  <>
                    <input
                      type="password"
                      value={apiKeyDraft}
                      onChange={(event) => setApiKeyDraft(event.target.value)}
                      placeholder={selectedProvider.placeholder}
                      autoComplete="off"
                    />
                    <input value={model} onChange={(event) => setModel(event.target.value)} placeholder="모델명" />
                    <div className="api-actions">
                      <button type="button" onClick={saveApiKey}>키 저장</button>
                      <button type="button" onClick={clearApiKey}>삭제</button>
                    </div>
                    <a className="api-link" href={selectedProvider.link} target="_blank" rel="noreferrer">
                      {selectedProvider.label} API 키 받으러 가기
                    </a>
                    <p>키는 서버 DB에 저장하지 않고 {profileLabel} 프로필의 이 브라우저에만 저장됩니다. 공용 PC에서는 저장하지 마세요.</p>
                  </>
                ) : (
                  <p>API 키 없이 내장 코치로 동작합니다. 비용은 들지 않지만 답변 품질은 외부 AI 모델보다 단순할 수 있습니다.</p>
                )}
              </section>

              <CoachCard
                coach={coach}
                persona={persona}
                icon={PersonaIcon}
                onCopy={(text) => {
                  copyText(text, "AI 질문");
                  completeMission(2);
                }}
              />

              <ProgressCard progress={progress} streak={streak} completed={completed.length} />
              {status && <div className="status-note">{status}</div>}
            </>
          )}

          {tab === "missions" && (
            <section>
              <div className="page-title">
                <span>저장되는 로드맵</span>
                <h1>매일 하나씩 깨는 AI 미션</h1>
              </div>
              {missions.map((mission) => (
                <MissionCard
                  key={mission.id}
                  mission={mission}
                  completed={completed.includes(mission.id)}
                  onComplete={completeMission}
                />
              ))}
            </section>
          )}

          {tab === "prompts" && (
            <section>
              <div className="page-title">
                <span>복사해서 바로 쓰기</span>
                <h1>왕초보 프롬프트 카드</h1>
              </div>
              <div className="search-box">
                <Search size={17} />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="직장, 장사, 콘텐츠 검색" />
              </div>
              <div className="prompt-stack">
                {filteredPrompts.map((prompt) => (
                  <article className="prompt-card" key={prompt.title}>
                    <span>{prompt.tag}</span>
                    <h2>{prompt.title}</h2>
                    <p>{prompt.prompt}</p>
                    <div>
                      <small>{prompt.uses}명 사용</small>
                      <button
                        onClick={() => {
                          copyText(prompt.prompt, prompt.title);
                          completeMission(2);
                        }}
                      >
                        <Copy size={15} />
                        복사
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {tab === "challenge" && (
            <section>
              <div className="page-title">
                <span>7일 습관 챌린지</span>
                <h1>AI랑 매일 한 번 대화하기</h1>
              </div>
              <div className="challenge-card">
                <div className="challenge-medal">
                  <Award size={36} />
                </div>
                <h2>{streak >= 7 ? "7일 챌린지 완료" : "첫 질문 마스터 챌린지"}</h2>
                <p>미션 완료와 실행 기록이 저장됩니다. 7칸을 채우면 AI 생활러 뱃지를 획득합니다.</p>
                <div className="challenge-days">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                    <span className={day <= streak ? "done" : ""} key={day}>
                      {day}
                    </span>
                  ))}
                </div>
                <button className="primary-action" onClick={() => setTab("home")}>
                  <Flame size={17} />
                  오늘 챌린지 계속하기
                </button>
              </div>
              <div className="badge-grid">
                {["첫 질문", "프롬프트 복사", "실행 기록", "미션 3개", "AI 생활러", "질문 고수"].map((badge, index) => (
                  <div className={`badge-card ${index < Math.min(completed.length, 6) ? "earned" : ""}`} key={badge}>
                    <Trophy size={20} />
                    <span>{badge}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "community" && (
            <section>
              <div className="page-title">
                <span>내 기기에 저장</span>
                <h1>오늘 AI로 해낸 일</h1>
              </div>
              <div className="post-compose">
                <textarea
                  value={postText}
                  onChange={(event) => setPostText(event.target.value)}
                  placeholder="예: AI에게 블로그 제목 10개를 뽑아달라고 해서 하나를 골랐어요."
                />
                <button className="primary-action" onClick={addPost}>
                  <MessageCircleQuestion size={17} />
                  기록 저장
                </button>
              </div>
              {posts.map((item) => (
                <article className="feed-card" key={item.id}>
                  <div>
                    <div className="feed-avatar">{item.id.startsWith("seed") ? "두" : "나"}</div>
                    <div>
                      <strong>{item.id.startsWith("seed") ? "두잇AI 사용자" : "내 기록"}</strong>
                      <span>{item.createdAt}</span>
                    </div>
                  </div>
                  <p>{item.text}</p>
                  <button>
                    <Sparkles size={15} />
                    실행 완료
                  </button>
                </article>
              ))}
            </section>
          )}
        </div>

        <nav className="bottom-tabs" aria-label="앱 메뉴">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button className={tab === item.id ? "active" : ""} key={item.id} onClick={() => setTab(item.id)}>
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {copied && (
          <div className="toast">
            <Check size={16} />
            {copied} 복사 완료
          </div>
        )}
      </section>

      <aside className="concept-panel">
        <span className="eyebrow">working MVP</span>
        <h2>이제 입력, 생성, 저장, 완료가 실제로 작동합니다</h2>
        <p>
          두잇AI는 사용자의 목표를 받아 서버 API로 맞춤 질문을 만들고, 미션 완료와 실행 기록을 브라우저에 저장합니다.
          사용자는 미사용, Claude, Gemini, ChatGPT 중 원하는 코치를 직접 선택할 수 있습니다.
        </p>
        <div className="concept-list">
          <div>
            <strong>생성</strong>
            <span>/api/coach에서 맞춤 질문 생성</span>
          </div>
          <div>
            <strong>저장</strong>
            <span>목표, 레벨, XP, 미션, 기록 유지</span>
          </div>
          <div>
            <strong>배포</strong>
            <span>Vercel에서 Next.js 앱으로 실행</span>
          </div>
        </div>
        <button className="reset-preview" onClick={resetApp}>
          <RotateCcw size={17} />
          내 앱 데이터 초기화
        </button>
      </aside>
    </main>
  );
}

function CoachCard({
  coach,
  persona,
  icon: Icon,
  onCopy
}: {
  coach: CoachResult | null;
  persona: Persona;
  icon: typeof Briefcase;
  onCopy: (text: string) => void;
}) {
  if (!coach) {
    return (
      <section className="first-question-card empty-coach">
        <div className="question-topline">
          <div className="persona-bubble" style={{ background: persona.color }}>
            <Icon size={18} />
          </div>
          <div>
            <span>아직 생성 전</span>
            <strong>{persona.label} 맞춤 AI 질문을 만들어보세요</strong>
          </div>
        </div>
        <p>위에 목표를 입력하고 “맞춤 질문 생성”을 누르면 실제로 저장되는 첫 질문과 실행 단계가 만들어집니다.</p>
      </section>
    );
  }

  return (
    <section className="first-question-card">
      <div className="question-topline">
        <div className="persona-bubble" style={{ background: persona.color }}>
          <Icon size={18} />
        </div>
        <div>
          <span>AI 코치 결과 · {coach.model}</span>
          <strong>{persona.label} 맞춤 첫 질문</strong>
        </div>
      </div>
      <p>{coach.question}</p>
      <button className="primary-action" onClick={() => onCopy(coach.question)}>
        <Copy size={17} />
        이 질문 복사하기
      </button>
      <div className="coach-steps">
        <strong>실행 단계</strong>
        {coach.steps.map((step, index) => (
          <span key={step}>
            {index + 1}. {step}
          </span>
        ))}
      </div>
      <div className="coach-checklist">
        {coach.checklist.map((item) => (
          <label key={item}>
            <input type="checkbox" />
            {item}
          </label>
        ))}
      </div>
      <div className="next-mission">다음 미션: {coach.nextMission}</div>
    </section>
  );
}

function ProgressCard({
  progress,
  streak,
  completed
}: {
  progress: number;
  streak: number;
  completed: number;
}) {
  return (
    <section className="progress-card">
      <div className="section-heading">
        <h2>이번 주 학습 현황</h2>
        <span>{streak}일 진행</span>
      </div>
      <div className="streak-row">
        {weekDays.map((day, index) => (
          <div className={`streak-day ${index < streak ? "done" : ""} ${index + 1 === streak ? "today" : ""}`} key={day}>
            <span>{day}</span>
            <Check size={13} />
          </div>
        ))}
      </div>
      <div className="level-row">
        <div>
          <strong>레벨 {Math.max(1, Math.ceil(completed / 2))} · AI 입문자</strong>
          <span>완료 미션 {completed}개</span>
        </div>
        <div className="level-ring">{progress}%</div>
      </div>
      <div className="progress-track">
        <div style={{ width: `${progress}%` }} />
      </div>
    </section>
  );
}

function MissionCard({
  mission,
  completed,
  onComplete
}: {
  mission: Mission;
  completed: boolean;
  onComplete: (id: number) => void;
}) {
  return (
    <article className={`mission-card ${completed ? "completed" : ""}`}>
      <div className="mission-top">
        <span className={`difficulty ${mission.difficulty}`}>{difficultyLabel[mission.difficulty]}</span>
        <span>{mission.minutes}분 · +{mission.xp} XP</span>
      </div>
      <h2>{mission.title}</h2>
      <p>{mission.description}</p>
      <button onClick={() => onComplete(mission.id)}>
        <Check size={16} />
        {completed ? "완료됨" : "완료 처리"}
      </button>
    </article>
  );
}
