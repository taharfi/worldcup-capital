-- Complete FIFA World Cup 2026 field (48 teams).
insert into public.nations(code,name,flag,base_price,circulating_shares,active) values
('CAN','Canada','🇨🇦',61,72000000,true),('MEX','Mexico','🇲🇽',70,72900000,true),('USA','USA','🇺🇸',68,73800000,true),
('AUS','Australia','🇦🇺',58,74700000,true),('IRQ','Iraq','🇮🇶',45,75600000,true),('IRN','IR Iran','🇮🇷',59,76500000,true),
('JPN','Japan','🇯🇵',69,77400000,true),('JOR','Jordan','🇯🇴',46,78300000,true),('KOR','Korea Republic','🇰🇷',64,79200000,true),
('QAT','Qatar','🇶🇦',50,80100000,true),('KSA','Saudi Arabia','🇸🇦',53,81000000,true),('UZB','Uzbekistan','🇺🇿',48,81900000,true),
('ALG','Algeria','🇩🇿',62,82800000,true),('CPV','Cabo Verde','🇨🇻',44,83700000,true),('COD','Congo DR','🇨🇩',47,84600000,true),
('CIV','Côte d''Ivoire','🇨🇮',64,85500000,true),('EGY','Egypt','🇪🇬',63,86400000,true),('GHA','Ghana','🇬🇭',58,87300000,true),
('MAR','Morocco','🇲🇦',70,94000000,true),('SEN','Senegal','🇸🇳',67,88200000,true),('RSA','South Africa','🇿🇦',52,89100000,true),
('TUN','Tunisia','🇹🇳',55,90000000,true),('CUW','Curaçao','🇨🇼',42,90900000,true),('HAI','Haiti','🇭🇹',41,91800000,true),
('PAN','Panama','🇵🇦',49,92700000,true),('ARG','Argentina','🇦🇷',89,122000000,true),('BRA','Brazil','🇧🇷',85,120000000,true),
('COL','Colombia','🇨🇴',72,93600000,true),('ECU','Ecuador','🇪🇨',66,94500000,true),('PAR','Paraguay','🇵🇾',57,95400000,true),
('URU','Uruguay','🇺🇾',73,96300000,true),('NZL','New Zealand','🇳🇿',45,97200000,true),('AUT','Austria','🇦🇹',65,98100000,true),
('BEL','Belgium','🇧🇪',74,99000000,true),('BIH','Bosnia and Herzegovina','🇧🇦',54,99900000,true),('CRO','Croatia','🇭🇷',70,100800000,true),
('CZE','Czechia','🇨🇿',61,101700000,true),('ENG','England','🇬🇧',78,112000000,true),('FRA','France','🇫🇷',90,118000000,true),
('GER','Germany','🇩🇪',82,102600000,true),('NED','Netherlands','🇳🇱',80,103500000,true),('NOR','Norway','🇳🇴',71,104400000,true),
('POR','Portugal','🇵🇹',81,105300000,true),('SCO','Scotland','🏴󠁧󠁢󠁳󠁣󠁴󠁿',59,106200000,true),('ESP','Spain','🇪🇸',84,109000000,true),
('SWE','Sweden','🇸🇪',65,107100000,true),('SUI','Switzerland','🇨🇭',68,108000000,true),('TUR','Türkiye','🇹🇷',66,108900000,true)
on conflict(code) do update set
  name=excluded.name,
  flag=excluded.flag,
  base_price=excluded.base_price,
  circulating_shares=excluded.circulating_shares,
  active=true;

-- Anything outside the official 48-team field is not exposed as an active market.
update public.nations set active=false where code not in (
  'CAN','MEX','USA','AUS','IRQ','IRN','JPN','JOR','KOR','QAT','KSA','UZB',
  'ALG','CPV','COD','CIV','EGY','GHA','MAR','SEN','RSA','TUN','CUW','HAI','PAN',
  'ARG','BRA','COL','ECU','PAR','URU','NZL','AUT','BEL','BIH','CRO','CZE','ENG',
  'FRA','GER','NED','NOR','POR','SCO','ESP','SWE','SUI','TUR'
);
