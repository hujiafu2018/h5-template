const participantRoles = {
  20: '烟酒店店老板',
  30: '销售经理',
  40: '经销商业务员',
  50: '消费者',
}
const residenceLabels = { 10: '乡镇', 20: '市区' }
const legacyConsumerLabels = { 120: '潭酒老客', 130: '意向客户' }
const storeConsumerType = 140

const records = (value) => Array.isArray(value)
  ? value.filter(item => item && typeof item === 'object')
  : []

function storeParticipants(detail, people) {
  const companions = people
    .filter(item => Number(item.type) !== storeConsumerType && item.name)
    .map(item => {
      const post = item.activityPersonInfoExtendBo?.companionPostName
      return post ? `${item.name}(${post})` : item.name
    })
  const invitationPhotos = Array.isArray(detail.invitationPhotos)
    ? detail.invitationPhotos.filter(url => typeof url === 'string' && url.trim())
    : []
  const consumerList = detail.activityConsumerPersonInfoList

  // 驻店详情以逐人名单是否存在区分新旧订单。
  if (Array.isArray(consumerList) && consumerList.length) {
    const rows = records(consumerList)
      .filter(item => item.type == null || Number(item.type) === storeConsumerType)
      .map(item => [
        String(item.name ?? '').trim(),
        String(item.contactPhoneNumber ?? '').trim(),
        String(item.activityPersonInfoExtendBo?.occupation ?? item.personType ?? '').trim(),
      ])
      .filter(row => row.some(Boolean))
    return {
      companions,
      invitationPhotos,
      tables: [{
        title: '参会消费者',
        count: rows.length,
        emptyText: '暂无参会消费者',
        headers: ['消费者姓名', '手机号', '职业/身份'],
        rows,
      }],
    }
  }

  const rows = records(detail.inStoreActivityPersonList).map(item => {
    const scene = item.scene ?? item.type
    const quantity = Number(item.activityPersonInfoExtendBo?.joinQty || item.joinQty || item.qty || 0)
    return [legacyConsumerLabels[scene] || scene || undefined, Number.isFinite(quantity) ? quantity : 0]
  })
  return {
    companions,
    invitationPhotos,
    tables: [{
      title: '消费者信息',
      count: rows.reduce((total, [, quantity]) => total + quantity, 0),
      headers: ['消费者类型', '人数'],
      rows,
    }],
  }
}

function haigeParticipants(participation) {
  const consumers = records(participation?.consumerList)
  const owners = records(participation?.orgList)
  return {
    count: participation ? consumers.length + owners.length : undefined,
    tables: [
      {
        title: '参会消费者',
        count: consumers.length,
        emptyText: '暂无参会消费者',
        headers: ['参会人姓名', '电话', '常驻地', '参加嗨歌嗨舞次数'],
        rows: consumers.map(item => [
          item.name,
          item.contactPhoneNumber,
          residenceLabels[item.addressType] || item.addressTypeDesc || item.address,
          item.activityPersonInfoExtendBo?.joinQty || 0,
        ]),
      },
      {
        title: '参会店老板',
        count: owners.length,
        emptyText: '暂无参会店老板',
        headers: ['网点名称', '网点ID', '参加嗨歌嗨舞次数'],
        rows: owners.map(item => [
          item.orgName,
          item.orgId,
          item.activityPersonInfoExtendBo?.joinQty || 0,
        ]),
      },
    ],
  }
}

export function buildParticipantInfo(detail, activityKey, participation) {
  const people = records(detail.activityPersonList)
  const evidence = detail.testingOrderFfmVo?.tastingWineSignInOrderVo?.signInEvidenceVoList
  const signInCount = new Set(records(evidence).map(item => item.employeeId).filter(Boolean)).size
  const info = {
    signInCount: activityKey === 'store' && !(Number(detail.goodsRequirementQty) || 0)
      ? undefined
      : signInCount,
    companions: [],
    invitationPhotos: [],
  }

  if (activityKey === 'store') return { ...info, ...storeParticipants(detail, people) }
  if (activityKey === 'haige') return { ...info, ...haigeParticipants(participation) }

  const showResidence = people.some(item => item.addressTypeDesc)
  return {
    ...info,
    count: people.length,
    tables: [{
      headers: ['姓名', '联系电话', '身份', '工作单位', ...(showResidence ? ['常驻地'] : [])],
      rows: people.map(item => [
        item.name,
        item.contactPhoneNumber,
        participantRoles[item.type],
        item.orgName,
        ...(showResidence ? [item.addressTypeDesc] : []),
      ]),
    }],
  }
}
