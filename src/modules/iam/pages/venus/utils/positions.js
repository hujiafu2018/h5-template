export function normalizePositions(data, targetTenantId) {
  const options = new Map()
  for (const company of data?.companyRespList ?? []) {
    for (const inauguration of company.inaugurationRespList ?? []) {
      for (const business of inauguration.businessRespList ?? []) {
        const employeeId = Number(company.employeeId)
        const businessId = Number(business.businessId)
        if (!(employeeId > 0 && businessId > 0)) continue
        // 认证接口的业务线 businessId 对应租户 tenantId。
        if (targetTenantId && businessId !== Number(targetTenantId)) continue

        const inaugurationId = String(inauguration.id || '')
        const key = `${employeeId}-${businessId}-${inaugurationId}`
        options.set(key, {
          key,
          employeeId,
          businessId,
          inaugurationId,
          companyName: company.companyName,
          employeeName: company.name,
          organizationName: inauguration.organizationResp?.name || inauguration.partnerVo?.name,
          jobTitle: inauguration.jobTitle,
          businessName: business.businessName,
        })
      }
    }
  }
  return [...options.values()]
}

