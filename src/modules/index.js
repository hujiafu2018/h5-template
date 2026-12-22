import { iamRoutes } from './iam/routes'
import { hrmRoutes } from './hrm/routes'
import { tradeRoutes } from './trade/routes'
import { promotionRoutes } from './promotion/routes'

export const moduleRoutes = [...iamRoutes, ...hrmRoutes, ...tradeRoutes, ...promotionRoutes]
