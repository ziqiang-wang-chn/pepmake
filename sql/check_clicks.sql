SELECT p.id, p.name, p.main_code, p.clicks_base, COUNT(tc.id) as clicks_logged
FROM partners p
LEFT JOIN traffic_clicks tc ON p.id = tc.partner_id
GROUP BY p.id;
