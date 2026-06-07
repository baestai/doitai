"use client";

import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronRight,
  Copy,
  Flame,
  HeartHandshake,
  Home as HomeIcon,
  MessageCircleQuestion,
  Play,
  RefreshCcw,
  Search,
  Sparkles,
  Star,
  Store,
  Trophy,
  Users,
  Wand2
} from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";

type PersonaId = "worker" | "owner" | "creator" | "student" | "home" | "senior";
type TabId = "home" | "missions" | "prompts" | "challenge" | "community";
type Difficulty = "easy" | "normal" | "hard";

type Persona = {
  id: PersonaId;
  label: string;
  icon: typeof Briefcase;
  color: string;
  firstQuestion: string;
  mission: string;
};

type Mission = {
  id: number;
  title: string;
  category: string;
  description: string;
  difficulty: Difficulty;
  minutes: number;
  xp: number;
  done?: boolean;
};

type PromptCard = {
  title: string;
  tag: string;
  prompt: string;
  uses: string;
};

const personas: Persona[] = [
  {
    id: "worker",
    label: "직장인",
    icon: Briefcase,
    color: "#2563eb",
    mission: "오늘 업무 3개를 AI에게 정리시키기",
    firstQuestion:
      "내가 오늘 해야 할 업무를 더 빠르게 끝내는 방법을 알려줘. 나는 이메일 답장, 보고서 정리, 회의 준비에 시간이 오래 걸려."
  },
  {
    id: "owner",
    label: "자영업자",
    icon: Store,
    color: "#f97316",
    mission: "우리 가게 홍보 문구 만들기",
    firstQuestion:
      "우리 가게를 처음 보는 손님이 관심 가질 만한 홍보 문구 5개를 만들어줘. 친근하고 믿음 가는 말투로 부탁해."
  },
  {
    id: "creator",
    label: "유튜버",
    icon: Sparkles,
    color: "#7c3aed",
    mission: "영상 제목 10개 뽑아보기",
    firstQuestion:
      "내 유튜브 영상 주제를 사람들이 클릭하고 싶게 제목 10개로 바꿔줘. 너무 과장하지 말고 궁금증이 생기게 해줘."
  },
  {
    id: "student",
    label: "학생",
    icon: BookOpen,
    color: "#16a34a",
    mission: "어려운 개념 쉽게 설명받기",
    firstQuestion:
      "내가 공부 중인 내용을 중학생도 이해할 수 있게 쉽게 설명해줘. 핵심 요약, 예시, 외우는 팁까지 알려줘."
  },
  {
    id: "home",
    label: "생활/가정",
    icon: HeartHandshake,
    color: "#db2777",
    mission: "생활 고민 해결 질문하기",
    firstQuestion:
      "내 생활에서 반복되는 불편함을 줄이는 방법을 알려줘. 바로 실천할 수 있는 쉬운 방법 3개로 정리해줘."
  },
  {
    id: "senior",
    label: "시니어",
    icon: Users,
    color: "#0f766e",
    mission: "AI에게 친절하게 설명받기",
    firstQuestion:
      "AI가 처음이라 어렵게 느껴져. 내가 따라 할 수 있도록 아주 천천히, 쉬운 말로 첫 사용법을 알려줘."
  }
];

const missions: Mission[] = [
  {
    id: 1,
    title: "AI에게 첫 질문하기",
    category: "첫걸음",
    description: "내 상황을 고르고 자동 완성된 질문을 복사해 AI에게 물어보세요.",
    difficulty: "easy",
    minutes: 3,
    xp: 20,
    done: true
  },
  {
    id: 2,
    title: "내 상황 한 줄 더 붙이기",
    category: "기초",
    description: "질문 앞에 직업, 목표, 어려운 점을 한 줄로 추가해 답변 품질을 올립니다.",
    difficulty: "easy",
    minutes: 5,
    xp: 30
  },
  {
    id: 3,
    title: "표로 정리해달라고 하기",
    category: "업무",
    description: "AI 답변을 표, 체크리스트, 단계별 실행안으로 바꿔보세요.",
    difficulty: "normal",
    minutes: 7,
    xp: 45
  },
  {
    id: 4,
    title: "카톡 답장 대신 써보기",
    category: "생활",
    description: "어색한 답장을 AI에게 부드럽고 예의 있게 다듬어달라고 요청합니다.",
    difficulty: "easy",
    minutes: 4,
    xp: 25
  },
  {
    id: 5,
    title: "업무 메일 초안 만들기",
    category: "직장",
    description: "목적, 받는 사람, 원하는 톤을 입력해 메일 초안을 만듭니다.",
    difficulty: "normal",
    minutes: 8,
    xp: 50
  },
  {
    id: 6,
    title: "7일 AI 습관 시작",
    category: "챌린지",
    description: "매일 하나씩 AI 질문을 완료하고 연속 학습 불꽃을 지켜보세요.",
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

const feed = [
  { name: "김민정", label: "직장인 Lv.4", text: "메일 초안 미션 해봤는데 답장 시간이 확 줄었어요.", stat: "34" },
  { name: "박성호", label: "자영업 Lv.6", text: "가게 이벤트 문구를 AI랑 만들었더니 손님 반응이 좋았습니다.", stat: "51" },
  { name: "이서윤", label: "시니어 Lv.2", text: "어려운 단어를 쉽게 풀어달라고 하니 드디어 AI가 덜 무서워졌어요.", stat: "27" }
];

const weekDays = ["월", "화", "수", "목", "금", "토", "일"];
const tabs = [
  { id: "home", label: "홈", icon: HomeIcon },
  { id: "missions", label: "미션", icon: Trophy },
  { id: "prompts", label: "프롬프트", icon: Wand2 },
  { id: "challenge", label: "챌린지", icon: Flame },
  { id: "community", label: "함께", icon: Users }
] satisfies { id: TabId; label: string; icon: typeof HomeIcon }[];

const difficultyLabel: Record<Difficulty, string> = {
  easy: "쉬움",
  normal: "보통",
  hard: "도전"
};

export default function Home() {
  const [tab, setTab] = useState<TabId>("home");
  const [personaId, setPersonaId] = useState<PersonaId>("worker");
  const [copied, setCopied] = useState("");
  const [search, setSearch] = useState("");
  const [completed, setCompleted] = useState<number[]>([1]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedPersona = window.localStorage.getItem("duait-persona") as PersonaId | null;
    const savedCompleted = window.localStorage.getItem("duait-completed");

    if (savedPersona && personas.some((item) => item.id === savedPersona)) {
      setPersonaId(savedPersona);
    }

    if (savedCompleted) {
      try {
        const parsed = JSON.parse(savedCompleted) as number[];
        if (Array.isArray(parsed)) {
          setCompleted(parsed.filter((item) => Number.isInteger(item)));
        }
      } catch {
        window.localStorage.removeItem("duait-completed");
      }
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    window.localStorage.setItem("duait-persona", personaId);
  }, [personaId, ready]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    window.localStorage.setItem("duait-completed", JSON.stringify(completed));
  }, [completed, ready]);

  const persona = personas.find((item) => item.id === personaId) ?? personas[0];
  const PersonaIcon = persona.icon;
  const progress = Math.round(((completed.length + 4) / 12) * 100);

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

  function copyText(text: string, label: string) {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }

    setCopied(label);
    window.setTimeout(() => setCopied(""), 1800);
  }

  function completeMission(id: number) {
    setCompleted((items) => (items.includes(id) ? items : [...items, id]));
  }

  return (
    <main className="duait-shell">
      <section className="phone-app" aria-label="두잇AI 모바일 앱 프로토타입">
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
            1,240 XP
          </div>
        </header>

        <div className="screen-scroll">
          {tab === "home" && (
            <>
              <section className="hero-card">
                <div className="hero-copy">
                  <span>오늘의 첫걸음</span>
                  <h1>AI에게 처음 물어볼 질문을 만들어드릴게요</h1>
                  <p>직업이나 상황을 고르면 바로 복사해서 쓸 수 있는 첫 질문이 완성됩니다.</p>
                </div>
                <button className="hero-play" onClick={() => copyText(persona.firstQuestion, "첫 질문")}>
                  <Play size={18} fill="currentColor" />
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
                        onClick={() => setPersonaId(item.id)}
                        style={{ "--persona": item.color } as CSSProperties}
                      >
                        <Icon size={19} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="first-question-card">
                <div className="question-topline">
                  <div className="persona-bubble" style={{ background: persona.color }}>
                    <PersonaIcon size={18} />
                  </div>
                  <div>
                    <span>Lv.1 미션</span>
                    <strong>{persona.mission}</strong>
                  </div>
                </div>
                <p>{persona.firstQuestion}</p>
                <button className="primary-action" onClick={() => copyText(persona.firstQuestion, "첫 질문")}>
                  <Copy size={17} />
                  이 질문 복사하기
                </button>
              </section>

              <section className="progress-card">
                <div className="section-heading">
                  <h2>이번 주 학습 현황</h2>
                  <span>5일 연속</span>
                </div>
                <div className="streak-row">
                  {weekDays.map((day, index) => (
                    <div className={`streak-day ${index < 5 ? "done" : ""} ${index === 4 ? "today" : ""}`} key={day}>
                      <span>{day}</span>
                      <Check size={13} />
                    </div>
                  ))}
                </div>
                <div className="level-row">
                  <div>
                    <strong>레벨 2 · AI 입문자</strong>
                    <span>다음 레벨까지 {100 - progress}%</span>
                  </div>
                  <div className="level-ring">{progress}%</div>
                </div>
                <div className="progress-track">
                  <div style={{ width: `${progress}%` }} />
                </div>
              </section>

              <section>
                <div className="section-heading">
                  <h2>오늘의 추천 미션</h2>
                  <button onClick={() => setTab("missions")}>전체 보기</button>
                </div>
                {missions.slice(1, 3).map((mission) => (
                  <MissionCard
                    key={mission.id}
                    mission={mission}
                    completed={completed.includes(mission.id)}
                    onComplete={completeMission}
                  />
                ))}
              </section>
            </>
          )}

          {tab === "missions" && (
            <section>
              <div className="page-title">
                <span>두잇AI 로드맵</span>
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
                      <button onClick={() => copyText(prompt.prompt, prompt.title)}>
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
                <h2>첫 질문 마스터 챌린지</h2>
                <p>7일 동안 매일 하나의 질문을 완성하면 “AI 생활러” 뱃지를 획득합니다.</p>
                <div className="challenge-days">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                    <span className={day <= 5 ? "done" : ""} key={day}>
                      {day}
                    </span>
                  ))}
                </div>
                <button className="primary-action">
                  <Flame size={17} />
                  오늘 챌린지 계속하기
                </button>
              </div>
              <div className="badge-grid">
                {["첫 질문", "3일 연속", "업무 해결", "프롬프트 복사", "AI 생활러", "질문 고수"].map((badge, index) => (
                  <div className={`badge-card ${index < 3 ? "earned" : ""}`} key={badge}>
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
                <span>함께 성장하기</span>
                <h1>오늘 AI로 해낸 일</h1>
              </div>
              <button className="post-box">
                <MessageCircleQuestion size={19} />
                오늘 AI에게 무엇을 물어봤나요?
              </button>
              {feed.map((item) => (
                <article className="feed-card" key={item.name}>
                  <div>
                    <div className="feed-avatar">{item.name.slice(0, 1)}</div>
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.label}</span>
                    </div>
                  </div>
                  <p>{item.text}</p>
                  <button>
                    <Sparkles size={15} />
                    도움돼요 {item.stat}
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
        <span className="eyebrow">AI beginner habit app</span>
        <h2>AI가 처음인 사람도 오늘 하나는 해내게 만드는 앱</h2>
        <p>
          두잇AI는 강의보다 성공 경험을 먼저 줍니다. 사용자는 상황을 고르고, 첫 질문을 복사하고,
          XP와 연속 학습으로 매일 돌아옵니다.
        </p>
        <div className="concept-list">
          <div>
            <strong>첫 화면</strong>
            <span>AI에게 첫 질문하기</span>
          </div>
          <div>
            <strong>핵심 루프</strong>
            <span>미션 완료 · XP · 스트릭 · 뱃지</span>
          </div>
          <div>
            <strong>수익화</strong>
            <span>프리미엄 미션팩 · 직장/장사/콘텐츠 코스</span>
          </div>
        </div>
        <button className="reset-preview" onClick={() => window.location.reload()}>
          <RefreshCcw size={17} />
          프로토타입 다시 보기
        </button>
      </aside>
    </main>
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
        {completed ? <Check size={16} /> : <ChevronRight size={16} />}
        {completed ? "완료됨" : "미션 시작"}
      </button>
    </article>
  );
}
