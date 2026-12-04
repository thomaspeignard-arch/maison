-- appliqué : migration "wishi_gift_message"
-- ajoute gift_message / gift_card aux vœux, recopiés depuis la réservation dans wishi_mark_received
alter table public.wishi_items add column if not exists gift_message text, add column if not exists gift_card int;
-- (corps de wishi_mark_received mis à jour : voir 001, ligne update + gift_message = r.message, gift_card = r.card_style)
