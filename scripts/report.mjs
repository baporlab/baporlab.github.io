// GitHub Actions 실행 화면에 문제를 눈에 띄게 남기는 도구.
// - 알림(annotation): 실행 화면 맨 위 "Annotations"에 노란색·빨간색으로 나옵니다.
// - 요약(summary): 실행 화면의 "Summary"에 표로 나옵니다.
// 로컬에서 실행할 때는 아무것도 하지 않습니다(터미널 출력은 각 스크립트가 따로 합니다).
import fs from 'node:fs';

const inActions = () => process.env.GITHUB_ACTIONS === 'true';
const esc = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escProp = (s) => esc(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

/** level: 'warning' | 'error'. file을 주면 그 파일에 붙은 알림이 됩니다. */
export function annotate(level, title, message, file) {
  if (!inActions()) return;
  const props = [file && `file=${escProp(file)}`, `title=${escProp(title)}`].filter(Boolean).join(',');
  console.log(`::${level} ${props}::${esc(message)}`);
}

/** 실행 요약에 마크다운을 덧붙입니다. */
export function addSummary(markdown) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!inActions() || !file) return;
  fs.appendFileSync(file, `${markdown}\n\n`);
}

/** 표의 한 칸에 넣을 수 있게 줄바꿈과 세로줄을 바꿉니다. */
export const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
