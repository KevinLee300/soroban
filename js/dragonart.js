// 守城夥伴的圖鑑、選蛋按鈕和戰場共用向量圖。
import { DRAGONS } from "./battle.js";

export const elements = {
  F: { name: "火", color: "#ff7747", mark: '<path d="M0 -16Q16 0 8 9Q0 17 -9 8Q-15 1 -6 -6L-5 1Q1 -5 0 -16Z"/>' },
  I: { name: "冰", color: "#54d4ed", mark: '<path fill="none" stroke-width="4" d="M0 -13V13M-11 -6L11 6M-11 6L11 -6M-4 -10L0 -7L4 -10M-4 10L0 7L4 10"/>' },
  T: { name: "雷", color: "#ffc33c", mark: '<path d="M-1 -14H9L2 -3H10L-7 15L-2 3H-10Z"/>' },
};
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 104" aria-hidden="true" stroke="#352648" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const mark = id => `<g fill="white" stroke="white" stroke-width="1.3">${elements[id].mark}</g>`;
export function eggArt(id) {
  return svg(`<ellipse cx="60" cy="95" rx="34" ry="6" fill="#352648" opacity=".14" stroke="none"/>
    <path fill="${elements[id].color}" d="M23 60C23 39 42 6 60 6S97 39 97 60C97 108 23 108 23 60Z"/>
    <path d="M26 69L40 76L52 68L64 77L76 66L93 71Q86 95 60 95T26 69Z" fill="#fff2bf"/>
    <path d="M37 42Q42 26 53 21" fill="none" stroke="white" opacity=".75" stroke-width="6"/>
    <g transform="translate(62 48)"><circle r="18" fill="#463756" stroke="none"/>${mark(id)}</g>`);
}

export function dragonArt(key) {
  const { color } = DRAGONS[key];
  const halves = draw => [...key].map((id, i) =>
    `<g transform="${i ? "translate(120 0) scale(-1 1)" : ""}" fill="${elements[id].color}">${draw(id)}</g>`).join("");
  return svg(`<ellipse fill="#402755" opacity=".14" stroke="none" cx="60" cy="97" rx="34" ry="5"/>
    ${halves(() => '<path d="M47 73Q34 43 4 48L12 62L5 74Q19 69 25 82L43 79Z"/><path d="M14 55L37 72" fill="none" stroke-width="2"/>')}
    <ellipse fill="${color}" cx="60" cy="73" rx="25" ry="24"/>
    <ellipse fill="#fff1bd" stroke="none" cx="60" cy="81" rx="14" ry="13"/>
    ${halves(id => `<path d="M36 34Q21 33 15 21Q13 42 28 49Z"/>
      <path d="${id === "F" ? "M34 26Q23 9 36 3Q35 12 49 17Z" : id === "I" ? "M31 23L30 3L48 18Z" : "M31 23L22 10L35 14L32 3L48 17Z"}"/>
      <ellipse fill="${color}" cx="39" cy="89" rx="11" ry="8"/>`)}
    <path fill="${color}" d="M24 46Q24 13 60 13T96 46Q99 73 60 73T24 46Z"/>
    <ellipse fill="#fff2cd" stroke="none" cx="60" cy="58" rx="24" ry="13"/>
    ${halves(() => '<ellipse cx="42" cy="43" rx="6" ry="8" fill="#30203f" stroke="none"/><circle cx="40" cy="40" r="2.6" fill="#fff" stroke="none"/><ellipse cx="35" cy="54" rx="6" ry="3.5" fill="#ef6572" stroke="none"/><circle cx="54" cy="54" r="1.6" stroke="none" fill="#482a33"/>')}
    <path d="M53 60Q60 68 67 60" fill="none" stroke-width="2.6"/>
    <g transform="translate(60 28) scale(.58)">${mark(key[0])}</g>
    <g transform="translate(60 82) scale(.58)"><circle r="16" fill="#483553" stroke="none"/>${mark(key[1])}</g>`);
}
