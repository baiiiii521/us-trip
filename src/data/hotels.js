// 四段住宿。名字、地址、电话按订单；人民币金额是按每晚房价换算的约数（原始订单金额以携程订单为准）。
// 纽约公寓只写大楼地址：房号、门禁码这类信息填在「订单夹」里，只存在自己手机上（网站是公开的）。
export const HOTELS = [
  {
    // 2026-12-16 改订：原 Hampton Inn（811 Massachusetts Ave）换成这家，携程订单已付 ¥1,878.60
    id: 'bos', city: 'bos', status: '已订', zh: '波士顿湾畔希尔顿逸林酒店',
    en: 'DoubleTree by Hilton Hotel Boston Bayside', addr: '240 Mt Vernon St, Boston, MA 02125', tel: '+1 617-822-3600',
    checkIn: '12/18', checkOut: '12/21', nights: 3, room: '两张双人床', cny: 1879, approx: false,
    parking: '酒店自带露天停车场，自助停车约 $27/天（希尔顿官网价，可随时进出），入住时说要停 3 晚。'
  },
  {
    id: 'dc', city: 'dc', status: '已订', zh: '国会山希尔顿花园酒店',
    en: 'Hilton Garden Inn Washington DC/U.S. Capitol', addr: '1225 First St NE, Washington, DC 20002', tel: '+1 202-408-4870',
    checkIn: '12/21', checkOut: '12/23', nights: 2, room: '两张大床', cny: 1219, approx: false,
    parking: '代客泊车或附近车库（约 $40–55/晚）。入住前打电话问清楚车高限制和进出时间。'
  },
  {
    // 2026-12-16 改订：原 Wyndham（400 Arch St，老城区）换成南费城体育场区这家，离 76人主场走路十几分钟
    id: 'phl', city: 'phl', status: '已订', zh: '费城 Live! 赌场酒店',
    en: 'Live! Casino & Hotel Philadelphia', addr: '900 Packer Ave, Philadelphia, PA 19148', tel: '+1 833-472-5483',
    checkIn: '12/23', checkOut: '12/24', nights: 1, room: '豪华大床（无障碍房）', cny: 1792, approx: false, payAtHotelCny: 155,
    parking: '酒店有室内停车楼，住客自助停车免费（多家订房平台写的；入住时再问一句）。散场后走回来，车不用动。'
  },
  {
    id: 'nyc', city: 'nyc', status: '已订', zh: 'AVA Fort Greene 公寓',
    en: 'AVA Fort Greene', addr: '343 Gold St, Brooklyn, NY 11201',
    checkIn: '12/24', checkOut: '12/31', nights: 7, room: '整套公寓', usdNightly: 90, priceTbd: true,
    parking: '12/24 还车前只停十几分钟卸行李：在大楼门口装卸区打双闪，一人看车一人搬。车已还，之后不用停车。'
  }
];

export const HOTEL_OF = Object.fromEntries(HOTELS.map((h) => [h.city, h]));

// 已订三家的人民币合计（约数）
export const BOOKED_CNY = HOTELS.filter((h) => h.cny).reduce((n, h) => n + h.cny, 0);

// 某家住宿的美元总价：按美元订的直接乘晚数，按人民币订的用汇率换算
export function hotelUsd(h, rate = 6.8) {
  return h.usdNightly ? h.usdNightly * h.nights : Math.round(h.cny / rate);
}

// 每日行程里“住：…”那一行
export function stayText(city) {
  const h = HOTEL_OF[city];
  return h ? `${h.zh} · ${h.addr}` : '';
}
