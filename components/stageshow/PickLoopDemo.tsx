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
  spinning: boolean;
  spun: boolean;
  wheelAngle: number;
  resultOpen: boolean;
};

const INITIAL: DemoState = {
  typed: "",
  added: false,
  spinning: false,
  spun: false,
  wheelAngle: 0,
  resultOpen: false,
};

const POSTER: DemoState = {
  typed: "",
  added: true,
  spinning: false,
  spun: true,
  wheelAngle: 1125,
  resultOpen: true,
};

const REST = {
  wide: { x: 420, y: 268 },
  compact: { x: 184, y: 318 },
};

const SLICES_BASE = [
  { label: "散步", color: "#e5cbf6" },
  { label: "電影", color: "#cbd8f6" },
  { label: "讀書", color: "#cde9df" },
  { label: "料理", color: "#f5e0c2" },
  { label: "休息", color: "#f0cedb" },
];

const SLICE_ADDED = { label: "單車", color: "#d8c8f5" };

async function script(a: Act<DemoState>) {
  await a.wait(500);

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
  await a.wait(520);

  // Beat 3: Click spin button -> wheel rotates smoothly
  a.mark("spin-wheel");
  await a.move({ at: "spin-btn", x: 0.78, y: 0.58 });
  await a.click();
  await a.set({ spinning: true, wheelAngle: 1125 });
  await a.move("rest");
  await a.wait(1650);

  // Beat 4: Payoff -> wheel settles and satellite result card reveals
  a.mark("payoff");
  await a.set({ spinning: false, spun: true, resultOpen: true });
  await a.wait(2200);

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
      accent="#9315cc"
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
                      <Bar w={52} h={6} tone={4} />
                      <Bar w={18} h={18} r={5} tone={2} />
                    </div>
                    <div className="pl-demo__side-item" data-active="true">
                      <span className="pl-demo__side-dot" />
                      <Text className="pl-demo__side-title">週末轉個念</Text>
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
                      <Badge tone="accent">週末</Badge>
                      <Bar w={36} h={18} r={99} tone={2} />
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

                {/* Right Column: Turntable Stage */}
                <div className="pl-demo__turntable">
                  <div className="pl-demo__wheel-shell">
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
                    <div className="pl-demo__hub">念</div>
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
                            <span>轉個念</span>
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

            {/* Satellite Result Card straddling the hero window's quiet lower-left/right margin */}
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
                <Bar w={56} h={5} tone={2} />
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
