// 2027 붉은 양의 해 첫 일출 카드 — 사이트 설정 파일
// 배포 후 아래 값만 채우면 GTM/GA4, 카카오톡 공유, 구글 애드센스가 자동 활성화됩니다.

window.SEKI_CONFIG = {
  // 배포된 실제 도메인 (끝에 슬래시 없이 입력)
  siteUrl: 'https://2027newyear-kimseki.vercel.app',

  // 카카오 개발자 콘솔(developers.kakao.com) JavaScript 키
  // 비워두면 모바일 OS 공유 시트(Web Share API) 또는 링크 복사로 자동 동작합니다.
  kakaoJsKey: '',

  // 구글 애드센스 설정 (승인 완료 후 입력 -> 엔딩 바텀시트 하단 분리 슬롯 자동 활성화)
  adsenseClient: '', // 예: 'ca-pub-1234567890123456'
  adsenseSlot: '',   // 예: '1234567890'

  // Google Tag Manager ID (기존 s2imagetopdf.com 사용 시: 'GTM-KK9KZGZH')
  gtmId: '',

  // Google Analytics 4 측정 ID (GTM 미사용 시 단독 입력, 기존 ID: 'G-S77KP3WG77')
  ga4Id: '',

  // 킴세키 인스타그램 계정 링크
  instagramUrl: 'https://www.instagram.com/kim_seki_/',
  instagramHandle: '@kim_seki_',

  // 기본 보낸 사람 (이름 없이 접속했을 때)
  defaultSender: '킴세키',
};
