import { hrmRoutes } from './hrm/routes'
import { tradeRoutes } from './trade/routes'

export const moduleRoutes = [...hrmRoutes, ...tradeRoutes]
