export const hrmRoutes = [
  {
    path: '/hrm/offer',
    name: 'HrmOffer',
    component: () => import('./pages/Offer.vue'),
    meta: {
      title: 'Offer 确认',
      module: 'hrm',
    },
  },
  {
    path: '/hrm/roster/edit',
    name: 'HrmRosterEdit',
    component: () => import('./pages/RosterEdit.vue'),
    meta: {
      title: '花名册信息',
      module: 'hrm',
    },
  },
]
