const PRODUCT_PHOTOS_DATA = {
  1: 'photo-1445282768818-728615cc910a',
  2: 'photo-1563565375-f3fdfdbefa83',
  3: 'photo-1576045057995-568f588f82fb',
  4: 'photo-1518977676601-b53f82aba655',
  5: 'photo-1560806887-1e4cd0b6cbd6',
  6: 'photo-1571771894821-ce9b6c11b08e',
  7: 'photo-1547514701-42782101795e',
  8: 'photo-1523049673857-eb18f1d7b578',
  9: 'photo-1550583724-b2692b85b150',
  10: 'photo-1486297678162-eb2a19b0a32d',
  11: 'photo-1555507036-ab1f4038808a',
  12: 'photo-1509440159596-0249088772ff',
  13: 'photo-1586201375761-83865001e31c',
  14: 'photo-1517673132405-a56a62b18caf',
  15: 'photo-1600271886742-f049cd451bba',
  16: 'photo-1602143407151-7111542de6e8'
};

const PRODUCT_PHOTO_OVERRIDES = {
  14: 'https://www.trinityhealthmichigan.com/sites/default/files/hg_features/hg_post/1af2c5aa59714c643525816af4853fec.jpg'
};

function getProductPhotoUrl(id, width = 600) {
  if (PRODUCT_PHOTO_OVERRIDES[id]) {
    return PRODUCT_PHOTO_OVERRIDES[id];
  }
  return `https://images.unsplash.com/${PRODUCT_PHOTOS_DATA[id]}?auto=format&fit=crop&w=${width}&q=80`;
}
