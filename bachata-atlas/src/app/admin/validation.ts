export function promoError(code: string, discount: string, url: string) {
  if (!code.trim() || Array.from(code).length > 40) return "코드는 1~40자로 입력해 주세요.";
  if (!discount.trim() || Array.from(discount).length > 80) return "할인 문구는 1~80자로 입력해 주세요.";
  if (!/^https:\/\/[^/?#\s]/.test(url) || /[\s\\]/.test(url) || !URL.canParse(url)) {
    return "https://로 시작하는 주소를 입력해 주세요.";
  }
  const parsed = new URL(url);
  if (parsed.username || parsed.password) return "주소에서 계정 정보를 제거해 주세요.";
  return "";
}

export function validCount(value: string) {
  return /^[0-9]+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647;
}
