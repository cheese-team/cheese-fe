/**
 * 백엔드에서 UTF-8 파일명을 Latin-1로 잘못 해석하여 반환하는 경우 복원한다.
 * 서버에서 반환된 파일명의 화면 표시를 위한 임시 대응으로,
 * 백엔드 인코딩 문제 수정 후 제거할 수 있다.
 */
export function decodeFileName(fileName: string): string {
  // Latin-1 범위를 벗어나는 문자가 있으면 원본 유지
  if (/[^\u0000-\u00FF]/.test(fileName)) {
    return fileName;
  }

  try {
    const bytes = Uint8Array.from(fileName, (char) => char.charCodeAt(0));

    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return fileName;
  }
}
