// Local images stored in frontend/public/assets/images/.
// No external image links are used anywhere in the app.

const u = (id) => `/assets/images/photo-${id}.jpg`;

const POOL = {
  beach1: u('1507525428034-b723cf961d3e'),
  beach2: u('1519046904884-53103b34b206'),
  beach3: u('1505118380757-91f5f5632de0'),
  lake: u('1476514525535-07fb3b4ae5f1'),
  valley: u('1506744038136-46273834b3fb'),
  peaks: u('1469474968028-56623f02e42e'),
  road: u('1501785888041-af3ef285b470'),
  travel: u('1488646953014-85cb44e25828'),
  himalaya: u('1544735716-392fe2489ffa'),
};

const DESTINATION_GALLERY = {
  Bali: [u('1537996194471-e657df975ab4'), u('1555400038-63f5ba517a47'), u('1518548419970-58e3b4079ab2'), u('1537953773345-d172ccf13cf1'), u('1573790387438-4da905039392'), POOL.beach1],
  Rajasthan: [u('1477587458883-47145ed94245'), u('1599661046289-e31897846e41'), u('1524492412937-b28074a5d7da'), POOL.peaks, POOL.road, POOL.travel],
  Santorini: [u('1570077188670-e3a8d69ac5ff'), u('1533105079780-92b9be482077'), u('1516483638261-f4dbaf036963'), POOL.beach2, POOL.beach3, POOL.lake],
  Paris: [u('1502602898657-3e91760cbb34'), u('1499856871958-5b9627545d1a'), u('1534351590666-13e3e96b5017'), u('1541849546-216549ae216d'), u('1513635269975-59663e0ac1ad'), POOL.travel],
  Tokyo: [u('1540959733332-eab4deabeeaf'), u('1503899036084-c55cdd92da26'), u('1528164344705-47542687000d'), u('1493976040374-85c8e12f0c0e'), u('1528360983277-13d401cdc186'), POOL.travel],
  Dubai: [u('1512453979798-5ea266f8880c'), u('1518684079-3c830dcef090'), u('1525625293386-3f8f99389edd'), u('1496442226666-8d4d0e62e6e9'), POOL.beach2, POOL.travel],
  Bangkok: [u('1508009603885-50cf7c579365'), u('1563492065599-3520f775eeed'), u('1589394815804-964ed0be2eb5'), u('1537996194471-e657df975ab4'), POOL.beach1, POOL.travel],
  Rome: [u('1552832230-c0197dd311b5'), u('1529260830199-42c24126f198'), u('1516483638261-f4dbaf036963'), u('1541849546-216549ae216d'), u('1583422409516-2895a77efded'), POOL.travel],
  Maldives: [u('1514282401047-d79a71a590e8'), u('1573843981267-be1999ff37cd'), POOL.beach1, POOL.beach2, POOL.beach3, u('1589394815804-964ed0be2eb5')],
  'Swiss Alps': [u('1506905925346-21bda4d32df4'), u('1530122037265-a5f1f91d3b99'), POOL.lake, POOL.valley, POOL.peaks, POOL.road],
  'New York': [u('1496442226666-8d4d0e62e6e9'), u('1534430480872-3498386e7856'), u('1513635269975-59663e0ac1ad'), u('1525625293386-3f8f99389edd'), u('1540959733332-eab4deabeeaf'), POOL.travel],
  Singapore: [u('1525625293386-3f8f99389edd'), u('1565967511849-76a60a516170'), u('1540959733332-eab4deabeeaf'), u('1512453979798-5ea266f8880c'), POOL.beach2, POOL.travel],
  Kyoto: [u('1493976040374-85c8e12f0c0e'), u('1528360983277-13d401cdc186'), u('1528164344705-47542687000d'), u('1540959733332-eab4deabeeaf'), u('1503899036084-c55cdd92da26'), POOL.valley],
  London: [u('1513635269975-59663e0ac1ad'), u('1526129318478-62ed807ebdf9'), u('1502602898657-3e91760cbb34'), u('1534351590666-13e3e96b5017'), u('1541849546-216549ae216d'), POOL.travel],
  Barcelona: [u('1583422409516-2895a77efded'), u('1539037116277-4db20889f2d4'), u('1516483638261-f4dbaf036963'), u('1570077188670-e3a8d69ac5ff'), POOL.beach1, POOL.travel],
  Istanbul: [u('1524231757912-21f4fe3a7200'), u('1541432901042-2d8bd64b4a9b'), u('1641128324972-af3212f0f6bd'), u('1552832230-c0197dd311b5'), POOL.lake, POOL.travel],
  Goa: [u('1512343879784-a960bf40e7f2'), u('1519046904884-53103b34b206'), POOL.beach1, POOL.beach3, u('1589394815804-964ed0be2eb5'), POOL.travel],
  Kerala: [u('1602216056096-3b40cc0c9944'), u('1593693397690-362cb9666fc2'), u('1512343879784-a960bf40e7f2'), POOL.lake, POOL.valley, POOL.beach2],
  Ladakh: [u('1581793745862-99fde7fa73d2'), POOL.himalaya, POOL.peaks, POOL.valley, POOL.road, u('1506905925346-21bda4d32df4')],
  Varanasi: [u('1561361513-2d000a50f0dc'), u('1524492412937-b28074a5d7da'), u('1477587458883-47145ed94245'), u('1599661046289-e31897846e41'), POOL.road, POOL.travel],
  'Cape Town': [u('1580060839134-75a5edca2e99'), POOL.beach1, POOL.beach3, POOL.peaks, POOL.road, u('1506973035872-a4ec16b8e8d9')],
  Sydney: [u('1506973035872-a4ec16b8e8d9'), POOL.beach1, POOL.beach2, POOL.beach3, u('1580060839134-75a5edca2e99'), POOL.travel],
  'Machu Picchu': [u('1526392060635-9d6019884377'), POOL.himalaya, POOL.peaks, POOL.valley, POOL.road, u('1506905925346-21bda4d32df4')],
  Iceland: [u('1531366936337-7c912a4589a7'), u('1504829857797-ddff29c27927'), POOL.lake, POOL.valley, POOL.peaks, u('1506905925346-21bda4d32df4')],
  Amsterdam: [u('1534351590666-13e3e96b5017'), u('1541849546-216549ae216d'), u('1499856871958-5b9627545d1a'), u('1502602898657-3e91760cbb34'), u('1513635269975-59663e0ac1ad'), POOL.travel],
  Prague: [u('1541849546-216549ae216d'), u('1534351590666-13e3e96b5017'), u('1502602898657-3e91760cbb34'), u('1499856871958-5b9627545d1a'), u('1552832230-c0197dd311b5'), POOL.travel],
  Cappadocia: [u('1641128324972-af3212f0f6bd'), u('1524231757912-21f4fe3a7200'), u('1541432901042-2d8bd64b4a9b'), POOL.peaks, POOL.road, POOL.travel],
  'Amalfi Coast': [u('1516483638261-f4dbaf036963'), u('1533587851505-d119e13fa0d7'), u('1570077188670-e3a8d69ac5ff'), u('1533105079780-92b9be482077'), POOL.beach2, POOL.beach3],
  Queenstown: [u('1507699622108-4be3abd695ad'), u('1530122037265-a5f1f91d3b99'), POOL.lake, POOL.valley, POOL.peaks, POOL.road],
  Phuket: [u('1589394815804-964ed0be2eb5'), u('1508009603885-50cf7c579365'), u('1563492065599-3520f775eeed'), POOL.beach1, POOL.beach2, POOL.beach3],
  Udaipur: ['/assets/images/dest-udaipur.jpg', u('1524492412937-b28074a5d7da'), u('1477587458883-47145ed94245'), u('1599661046289-e31897846e41'), POOL.lake, POOL.travel],
  Manali: ['/assets/images/dest-manali.jpg', POOL.himalaya, POOL.peaks, POOL.valley, POOL.road, u('1506905925346-21bda4d32df4')],
  Rishikesh: ['/assets/images/dest-rishikesh.jpg', POOL.himalaya, POOL.valley, POOL.lake, u('1561361513-2d000a50f0dc'), POOL.road],
  Petra: ['/assets/images/dest-petra.jpg', POOL.peaks, POOL.road, u('1524231757912-21f4fe3a7200'), u('1641128324972-af3212f0f6bd'), POOL.travel],
  Cairo: ['/assets/images/dest-cairo.jpg', u('1512453979798-5ea266f8880c'), u('1524231757912-21f4fe3a7200'), POOL.road, POOL.peaks, POOL.travel],
  Banff: ['/assets/images/dest-banff.jpg', POOL.lake, POOL.peaks, POOL.valley, u('1506905925346-21bda4d32df4'), u('1530122037265-a5f1f91d3b99')],
  Zanzibar: ['/assets/images/dest-zanzibar.jpg', POOL.beach1, POOL.beach2, POOL.beach3, u('1514282401047-d79a71a590e8'), POOL.travel],
  Lisbon: ['/assets/images/dest-lisbon.jpg', u('1583422409516-2895a77efded'), u('1516483638261-f4dbaf036963'), u('1541849546-216549ae216d'), POOL.beach2, POOL.travel],
  Seoul: ['/assets/images/dest-seoul.jpg', u('1540959733332-eab4deabeeaf'), u('1493976040374-85c8e12f0c0e'), u('1528164344705-47542687000d'), u('1528360983277-13d401cdc186'), POOL.travel],
  'Rio de Janeiro': ['/assets/images/dest-rio.jpg', POOL.beach1, POOL.beach2, POOL.beach3, POOL.peaks, POOL.travel],
};

const DEFAULT_GALLERY = [
  u('1537996194471-e657df975ab4'),
  u('1570077188670-e3a8d69ac5ff'),
  u('1506905925346-21bda4d32df4'),
  u('1540959733332-eab4deabeeaf'),
  u('1514282401047-d79a71a590e8'),
  u('1526392060635-9d6019884377'),
  u('1531366936337-7c912a4589a7'),
  u('1502602898657-3e91760cbb34'),
];

export function getGalleryForDestination(destName) {
  if (!destName) return DEFAULT_GALLERY;
  return DESTINATION_GALLERY[destName] || DEFAULT_GALLERY;
}
