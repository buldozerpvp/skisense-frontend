import { FONT_DISPLAY, FONT_SANS, LIGHT_COLORS } from "@/shared/design/tokens";
import { SHARE_CARD_PAD, SHARE_CARD_SIZE } from "@/features/offers/offer-detail/constants";

export interface ShareCardContent {
  resort: string;
  hotel: string;
  operator: string;
  price: string;
  priceNote: string;
  facts: string;
  included: string[];
  footer: string;
  rtl: boolean;
}

const WHITE = "#FFFFFF";
const SNOW_SEED = 11;
const SNOW_FLAKES = 46;

const fit = (ctx: CanvasRenderingContext2D, text: string, width: number): string => {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text.length;
  while (cut > 1 && ctx.measureText(`${text.slice(0, cut)}…`).width > width) cut -= 1;
  return `${text.slice(0, cut).trimEnd()}…`;
};

const roundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const drawSnow = (ctx: CanvasRenderingContext2D, width: number, height: number): void => {
  let seed = SNOW_SEED;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let index = 0; index < SNOW_FLAKES; index += 1) {
    const x = next() * width;
    const y = next() * height;
    const r = 1.5 + next() * 3.5;
    ctx.globalAlpha = 0.12 + next() * 0.25;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = WHITE;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

export const drawShareCard = (canvas: HTMLCanvasElement, content: ShareCardContent): void => {
  const { width, height } = SHARE_CARD_SIZE;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const pad = SHARE_CARD_PAD;
  const inner = width - pad * 2;
  const x = (offset: number) => (content.rtl ? width - pad - offset : pad + offset);
  const align: CanvasTextAlign = content.rtl ? "right" : "left";
  const alignEnd: CanvasTextAlign = content.rtl ? "left" : "right";
  ctx.direction = content.rtl ? "rtl" : "ltr";
  ctx.textBaseline = "alphabetic";

  const ground = ctx.createLinearGradient(0, 0, width, height);
  ground.addColorStop(0, LIGHT_COLORS.brandDeep);
  ground.addColorStop(0.55, LIGHT_COLORS.brand);
  ground.addColorStop(1, LIGHT_COLORS.sky);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(width * 0.32, height * 0.58);
  ctx.lineTo(width * 0.48, height * 0.74);
  ctx.lineTo(width * 0.7, height * 0.46);
  ctx.lineTo(width, height * 0.8);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  drawSnow(ctx, width, height);

  ctx.fillStyle = WHITE;
  ctx.textAlign = align;
  ctx.font = `800 34px ${FONT_DISPLAY}`;
  ctx.fillText("❄ SkiSense", x(0), pad + 26);

  ctx.font = `700 26px ${FONT_SANS}`;
  const operator = fit(ctx, content.operator, 360);
  const pillWidth = ctx.measureText(operator).width + 44;
  const pillX = content.rtl ? pad : width - pad - pillWidth;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  roundedRect(ctx, pillX, pad - 8, pillWidth, 46, 23);
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.textAlign = "center";
  ctx.fillText(operator, pillX + pillWidth / 2, pad + 24);

  ctx.textAlign = align;
  ctx.font = `800 68px ${FONT_DISPLAY}`;
  ctx.fillText(fit(ctx, content.resort, inner), x(0), 222);

  ctx.globalAlpha = 0.88;
  ctx.font = `600 34px ${FONT_SANS}`;
  ctx.fillText(fit(ctx, content.hotel, inner), x(0), 276);

  ctx.globalAlpha = 0.8;
  ctx.font = `500 28px ${FONT_SANS}`;
  ctx.fillText(fit(ctx, content.facts, inner), x(0), 326);
  ctx.globalAlpha = 1;

  ctx.font = `800 104px ${FONT_DISPLAY}`;
  ctx.fillText(content.price, x(0), 470);
  const priceWidth = ctx.measureText(content.price).width;
  ctx.globalAlpha = 0.85;
  ctx.font = `500 28px ${FONT_SANS}`;
  ctx.fillText(fit(ctx, content.priceNote, inner - priceWidth - 28), x(priceWidth + 28), 466);
  ctx.globalAlpha = 1;

  if (content.included.length > 0) {
    ctx.font = `600 26px ${FONT_SANS}`;
    let offset = 0;
    for (const item of content.included) {
      const label = `✓ ${item}`;
      const w = ctx.measureText(label).width + 36;
      if (offset + w > inner) break;
      const left = content.rtl ? width - pad - offset - w : pad + offset;
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      roundedRect(ctx, left, 508, w, 44, 22);
      ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.textAlign = "center";
      ctx.fillText(label, left + w / 2, 539);
      offset += w + 12;
    }
  }

  ctx.textAlign = alignEnd;
  ctx.globalAlpha = 0.7;
  ctx.font = `500 22px ${FONT_SANS}`;
  ctx.fillText(fit(ctx, content.footer, inner), content.rtl ? pad : width - pad, height - 30);
  ctx.globalAlpha = 1;
};

export const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob | null> => {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
};
