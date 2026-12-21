// 시험용 내용 파일: 이름 끝이 -dev인 파일(예: src/content/openings/test-intern-closed-dev.md, publications/10.1000-x-dev.yml)
// - .gitignore로 git에 올라가지 않습니다. 그래서 실제 사이트와 GitHub Actions에는 처음부터 없습니다.
// - 내 컴퓨터의 개발 서버·빌드·개발용 관리 화면(/admin-dev/)에서는 보입니다.
// - npm run verify(푸시 전 점검 포함)는 HIDE_DEV_CONTENT=1로 돌아 이 파일들을 빼고 봅니다. 그래서 점검 결과가 GitHub과 같습니다.

/** 시험용 파일 이름: 확장자 바로 앞이 -dev */
export const DEV_CONTENT = /-dev\.[^./\\]+$/;
/** 내용 불러오기(glob)에서 시험용 파일을 빼는 패턴 */
export const DEV_CONTENT_GLOB = '!**/*-dev.*';

export const isDevContent = (/** @type {string} */ file) => DEV_CONTENT.test(file);
/** 지금 시험용 파일을 빼고 보는가(npm run verify) */
export const hideDevContent = () => globalThis.process?.env?.HIDE_DEV_CONTENT === '1';
/** 이 파일을 내용으로 읽어도 되는가 */
export const keepContent = (/** @type {string} */ file) => !(hideDevContent() && isDevContent(file));
