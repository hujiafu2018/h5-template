export const hrmRoutes = [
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
