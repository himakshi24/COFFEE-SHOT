const Offer = require('../models/Offer');

const getActiveMenuOffers = async (menuItemIds, now = new Date()) => {
  const uniqueMenuItemIds = [...new Set(menuItemIds.map(String).filter(Boolean))];
  if (!uniqueMenuItemIds.length) return new Map();

  const offers = await Offer.find({
    menuItemId: { $in: uniqueMenuItemIds },
    isActive: true,
    validUntil: { $gte: now },
  });
  const offersByItemId = new Map();

  offers.forEach((offer) => {
    const itemId = String(offer.menuItemId);
    const currentOffer = offersByItemId.get(itemId);
    if (!currentOffer || Number(offer.discountPercent) > Number(currentOffer.discountPercent)) {
      offersByItemId.set(itemId, offer);
    }
  });

  return offersByItemId;
};

module.exports = getActiveMenuOffers;
