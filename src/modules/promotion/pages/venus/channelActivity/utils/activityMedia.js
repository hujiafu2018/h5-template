export function buildActivityMedia(typeKey, tenantId, media) {
  const store = typeKey === 'store'
  const haige = typeKey === 'haige'
  const execution = store || haige
  const urls = value => Array.isArray(value)
    ? value.filter(url => typeof url === 'string' && url.trim())
    : []

  const groups = [
    {
      label: store ? '网点门头及堆头照片' : haige ? '用餐门头照片' : '用餐店招照片',
      urls: urls(media?.restaurantPhotos),
    },
    {
      label: execution ? '活动现场执行照片' : '活动执行照片',
      urls: urls(media?.executePhotos),
    },
    {
      label: store ? '带菜购买记录照片' : haige ? '餐费购买记录照片' : '盖章的餐单',
      urls: urls(media?.mealsMenuPhotos),
    },
  ]
  const decorations = urls(media?.onsiteDecoratePhotoUrls)
  if (typeKey === 'tasting' && decorations.length) {
    groups.push({ label: '现场布置照片', urls: decorations })
  }
  if (store && ![2, 3].includes(Number(tenantId))) {
    groups.push({ label: '赠送伴手礼照片', urls: urls(media?.giveSouvenirPhotoUrls) })
  }

  const videos = store ? [] : urls(media?.activityVideos)
  const showVideo = typeKey === 'social' || videos.length > 0
  return {
    title: showVideo ? '活动现场照片和视频' : '活动现场照片',
    groups: execution ? groups.filter(group => group.urls.length) : groups,
    video: showVideo ? {
      label: haige ? '现场数桌视频' : '活动视频',
      urls: videos,
      video: true,
    } : null,
  }
}
