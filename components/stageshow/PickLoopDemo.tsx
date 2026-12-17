"use client";

import {
  Bar,
  Badge,
  Button,
  Check,
  Collapse,
  Field,
  Icon,
  Roll,
  Row,
  Stage,
  States,
  Text,
  Window,
  type Act,
  type Theme,
} from "./kit";
import "./pickloop-demo.css";

type DemoState = {
  typed: string;
  added: boolean;
  hubPressed: boolean;
  spinning: boolean;
  spun: boolean;
  wheelAngle: number;
  resultOpen: boolean;
};

const INITIAL: DemoState = {
  typed: "",
  added: false,
  hubPressed: false,
  spinning: false,
  spun: false,
  wheelAngle: 0,
  resultOpen: false,
};

const POSTER: DemoState = {
  typed: "",
  added: true,
  hubPressed: false,
  spinning: false,
  spun: true,
  wheelAngle: 1485,
  resultOpen: true,
};

const REST = {
  wide: { x: 420, y: 268 },
  compact: { x: 184, y: 318 },
};

// Matches Carnival Pop (派對遊樂) high-contrast pastel wheel slices
const SLICES_BASE = [
  { label: "散步", color: "#ffd6df" },
  { label: "電影", color: "#ffe7b3" },
  { label: "讀書", color: "#cdeeff" },
  { label: "料理", color: "#d3f5dc" },
  { label: "休息", color: "#e7d9ff" },
];

const SLICE_ADDED = { label: "單車", color: "#ffdcc4" };

async function script(a: Act<DemoState>) {
  await a.wait(480);

  // Beat 1: Focus input field and type a new option
  a.mark("type-option");
  await a.move({ at: "field-box", x: 0.38, y: 0.5 });
  await a.click();
  await a.type("typed", "河濱騎單車");
  await a.wait(260);

  // Beat 2: Click add button -> new row opens in list & wheel updates
  a.mark("add-option");
  await a.move({ at: "add-btn", x: 0.72, y: 0.55 });
  await a.click();
  await a.set({ typed: "", added: true });
  await a.wait(500);

  // Beat 3: Click the center "轉" hub directly -> energetic spin
  a.mark("spin-hub");
  await a.move({ at: "hub-btn", x: 0.56, y: 0.56 });
  await a.set({ hubPressed: true });
  await a.click();
  await a.set({ hubPressed: false, spinning: true, wheelAngle: 1485 });
  await a.move("rest");
  await a.wait(1850);

  // Beat 4: Payoff -> wheel settles with glow ring & satellite result card reveals
  a.mark("payoff");
  await a.set({ spinning: false, spun: true, resultOpen: true });
  await a.wait(2300);

  // Loop Reset: reverse stagger exit around the product anchor
  await a.set((s) => ({ ...s, resultOpen: false, spun: false }));
  await a.wait(320);
  await a.set((s) => ({ ...s, added: false }));
  await a.wait(280);
  await a.snap({ ...INITIAL });
}

export function PickLoopDemo({ theme = "light" }: { theme?: Theme }) {
  return (
    <Stage<DemoState>
      width={720}
      height={336}
      compact={{ below: 620, width: 358, height: 368 }}
      initial={INITIAL}
      poster={POSTER}
      script={script}
      theme={theme}
      accent="#c62e4d"
      cursor={{ at: REST, ripple: true }}
      className="pl-demo"
    >
      {(s, _rect, layout) => {
        const slices = s.added ? [...SLICES_BASE, SLICE_ADDED] : SLICES_BASE;
        const count = slices.length;

        return (
          <>
            <Window url="pickloop.app" urlShape="pill" className="pl-demo__window">
              <div className="pl-demo__body">
                {/* Left Sidebar (hidden on compact layout to preserve focal clarity) */}
                {layout === "wide" && (
                  <aside className="pl-demo__sidebar">
                    <div className="pl-demo__side-head">
                      <span className="pl-demo__logo" aria-hidden="true">
                        <svg viewBox="0 0 36 36" fill="none">
                          <path
                            d="M 16.5 19.5 L 28.4 12.6 A 13.7 13.7 0 1 1 16.5 5.8 Z"
                            fill="var(--ss-accent)"
                          />
                          <path
                            d="M 19.6 16.4 L 19.6 3.5 A 12.9 12.9 0 0 1 30.8 9.95 Z"
                            fill="#1e50c8"
                          />
                          <circle cx="16.5" cy="19.5" r="3.1" fill="var(--ss-surface)" />
                        </svg>
                      </span>
                      <Bar w={52} h={6} tone={4} />
                    </div>
                    <div className="pl-demo__side-item" data-active="true">
                      <span className="pl-demo__side-dot" />
                      <Text className="pl-demo__side-title">週末轉轉樂</Text>
                    </div>
                    <div className="pl-demo__side-item">
                      <Bar w={10} h={10} r={5} tone={2} />
                      <Bar w={64} h={6} tone={3} />
                    </div>
                    <div className="pl-demo__side-item">
                      <Bar w={10} h={10} r={5} tone={2} />
                      <Bar w={48} h={6} tone={2} />
                    </div>
                    <div className="pl-demo__side-tags">
                      <Badge tone="accent">派對遊樂</Badge>
                      <Bar w={30} h={18} r={99} tone={2} />
                    </div>
                  </aside>
                )}

                {/* Middle Column: Quick Entry + Option List */}
                <div className="pl-demo__editor">
                  <div className="pl-demo__compose">
                    <Field
                      placeholder="輸入選項…"
                      value={s.typed}
                      box={{ "data-target": "field-box" }}
                      className="pl-demo__field"
                    />
                    <Button
                      variant={s.typed ? "primary" : "secondary"}
                      size="medium"
                      data-target="add-btn"
                      icon={<Icon name="plus" size={14} />}
                    >
                      新增
                    </Button>
                  </div>

                  <div className="pl-demo__list" data-crop>
                    <Collapse open={s.added}>
                      <Row
                        pad={8}
                        selected={s.spun}
                        lead={<Check on size={15} />}
                        title={<Text className="pl-demo__row-text pl-demo__row-text--new">河濱騎單車</Text>}
                      >
                        <Badge tone="accent">新加入</Badge>
                      </Row>
                    </Collapse>

                    <Row
                      pad={8}
                      lead={<Check on size={15} />}
                      title={<Text className="pl-demo__row-text">散步走走</Text>}
                    >
                      <Bar w={24} h={5} tone={2} />
                    </Row>

                    <Row
                      pad={8}
                      lead={<Check on size={15} />}
                      title={<Text className="pl-demo__row-text">看一部電影</Text>}
                    >
                      <Bar w={28} h={5} tone={2} />
                    </Row>

                    {[68, 52, 74, 46].map((w, idx) => (
                      <Row
                        key={idx}
                        pad={8}
                        lead={<Bar w={14} h={14} r={4} tone={2} />}
                        title={<Bar w={w} h={6} tone={3} />}
                      >
                        <Bar w={20} h={5} tone={1} />
                      </Row>
                    ))}
                  </div>
                </div>

                {/* Right Column: Clean-Bezel Turntable Stage with Clickable "轉" Hub */}
                <div className="pl-demo__turntable">
                  <div
                    className="pl-demo__wheel-shell"
                    data-spinning={s.spinning || undefined}
                    data-settled={s.spun || undefined}
                  >
                    <span className="pl-demo__halo" aria-hidden />
                    <div className="pl-demo__pointer" aria-hidden />
                    <div
                      className="pl-demo__disc"
                      style={{ transform: `rotate(${s.wheelAngle}deg)` }}
                    >
                      <svg viewBox="0 0 160 160" className="pl-demo__svg" aria-hidden>
                        {slices.map((slice, i) => {
                          const a = (i * 2 * Math.PI) / count - Math.PI / 2;
                          const b = ((i + 1) * 2 * Math.PI) / count - Math.PI / 2;
                          const mid = (a + b) / 2;
                          return (
                            <g key={slice.label}>
                              <path
                                d={`M 80 80 L ${80 + 76 * Math.cos(a)} ${80 + 76 * Math.sin(a)} A 76 76 0 0 1 ${80 + 76 * Math.cos(b)} ${80 + 76 * Math.sin(b)} Z`}
                                fill={slice.color}
                                stroke="var(--ss-surface)"
                                strokeWidth="1.5"
                              />
                              <text
                                x={80 + 48 * Math.cos(mid)}
                                y={80 + 48 * Math.sin(mid)}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="pl-demo__slice-text"
                                transform={`rotate(${(mid * 180) / Math.PI + 90}, ${80 + 48 * Math.cos(mid)}, ${80 + 48 * Math.sin(mid)})`}
                              >
                                {slice.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                    <div
                      className="pl-demo__hub"
                      data-target="hub-btn"
                      data-pressed={s.hubPressed || undefined}
                      data-spinning={s.spinning || undefined}
                    >
                      轉
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    size="large"
                    data-target="spin-btn"
                    className="pl-demo__spin-btn"
                  >
                    <States
                      value={s.spinning ? "spinning" : s.spun ? "done" : "idle"}
                      states={{
                        idle: (
                          <span className="pl-demo__btn-state">
                            <Icon name="play" size={13} filled />
                            <span>開始轉盤</span>
                          </span>
                        ),
                        spinning: (
                          <span className="pl-demo__btn-state">
                            <Icon name="clock" size={13} />
                            <span>轉動中…</span>
                          </span>
                        ),
                        done: (
                          <span className="pl-demo__btn-state">
                            <Icon name="check" size={13} />
                            <span>再轉一次</span>
                          </span>
                        ),
                      }}
                    />
                  </Button>
                </div>
              </div>
            </Window>

            {/* Satellite Result Card straddling the hero window's quiet lower-left margin */}
            <div
              className="pl-demo__satellite"
              data-show={s.resultOpen || undefined}
              data-target="result-card"
            >
              <div className="pl-demo__sat-head">
                <span className="pl-demo__sat-badge">
                  <Check on={s.resultOpen} size={14} />
                </span>
                <Text className="pl-demo__sat-eyebrow">本次抽選結果</Text>
              </div>
              <div className="pl-demo__sat-result">
                <Roll variant="fade">{s.resultOpen ? "河濱騎單車" : "等待轉動"}</Roll>
              </div>
              <div className="pl-demo__sat-meta">
                <Badge tone="accent">星火盛典 · 5s</Badge>
                <Badge tone="success">1 / 6 等機率</Badge>
              </div>
            </div>

            <span
              data-target="rest"
              style={{ position: "absolute", left: REST[layout].x, top: REST[layout].y }}
            />
          </>
        );
      }}
    </Stage>
  );
}
