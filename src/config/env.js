const DEV_GATEWAY = 'https://gateway.test.tanjiu.cn'
const PROD_GATEWAY = 'https://gateway.tanjiu.cn'

export function getBaseURL() {
  const useTestGateway = import.meta.env.DEV || import.meta.env.MODE === 'test'
  return useTestGateway ? DEV_GATEWAY : PROD_GATEWAY
}
