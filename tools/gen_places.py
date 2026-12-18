import csv, json, sys, collections
# Zdroje: OurAirports airports.csv, mwgg/Airports airports.json (uložit jako mwgg.json), mledoze/countries countries.json
# Použití: python3 tools/gen_places.py src/data cesta/k/datum/
D=sys.argv[2] if len(sys.argv) > 2 else 'datasets/'
OUT=sys.argv[1]
cs_city = {
 'Prague':'Praha','Brno':'Brno','Ostrava':'Ostrava','Pardubice':'Pardubice','Karlovy Vary':'Karlovy Vary',
 'Vienna':'Vídeň','Bratislava':'Bratislava','Munich':'Mnichov','Berlin':'Berlín','Frankfurt am Main':'Frankfurt','Frankfurt':'Frankfurt',
 'Hamburg':'Hamburk','Dresden':'Drážďany','Leipzig':'Lipsko','Düsseldorf':'Düsseldorf','Cologne':'Kolín nad Rýnem','Köln':'Kolín nad Rýnem','Nuremberg':'Norimberk','Nürnberg':'Norimberk','Stuttgart':'Stuttgart',
 'Zurich':'Curych','Zürich':'Curych','Geneva':'Ženeva','Basel':'Basilej','Warsaw':'Varšava','Krakow':'Krakov','Kraków':'Krakov','Katowice':'Katovice','Gdansk':'Gdaňsk','Gdańsk':'Gdaňsk','Wroclaw':'Vratislav','Wrocław':'Vratislav',
 'Budapest':'Budapešť','London':'Londýn','Paris':'Paříž','Nice':'Nice','Marseille':'Marseille','Lyon':'Lyon','Rome':'Řím','Milan':'Milán','Venice':'Benátky','Naples':'Neapol','Florence':'Florencie','Bologna':'Boloňa','Turin':'Turín','Pisa':'Pisa','Bari':'Bari','Catania':'Catania','Palermo':'Palermo','Cagliari':'Cagliari','Olbia':'Olbia',
 'Madrid':'Madrid','Barcelona':'Barcelona','Malaga':'Málaga','Málaga':'Málaga','Palma De Mallorca':'Palma de Mallorca','Palma de Mallorca':'Palma de Mallorca','Seville':'Sevilla','Valencia':'Valencie','Alicante':'Alicante','Ibiza':'Ibiza',
 'Lisbon':'Lisabon','Porto':'Porto','Faro':'Faro','Funchal':'Funchal','Athens':'Atény','Thessaloniki':'Soluň','Heraklion':'Heraklion','Rhodes':'Rhodos','Rodes Island':'Rhodos','Corfu':'Korfu','Kerkyra Island':'Korfu','Chania':'Chania','Kos':'Kos','Kos Island':'Kos','Zakynthos':'Zakynthos','Zakynthos Island':'Zakynthos','Santorini Island':'Santorini','Mykonos Island':'Mykonos',
 'Amsterdam':'Amsterdam','Brussels':'Brusel','Copenhagen':'Kodaň','Stockholm':'Stockholm','Oslo':'Oslo','Helsinki':'Helsinky','Reykjavik':'Reykjavík','Dublin':'Dublin','Edinburgh':'Edinburgh','Manchester':'Manchester',
 'Split':'Split','Dubrovnik':'Dubrovník','Zagreb':'Záhřeb','Zadar':'Zadar','Pula':'Pula','Rijeka':'Rijeka','Ljubljana':'Lublaň','Belgrade':'Bělehrad','Sofia':'Sofie','Varna':'Varna','Burgas':'Burgas','Bucharest':'Bukurešť','Tivat':'Tivat','Podgorica':'Podgorica','Tirana':'Tirana','Skopje':'Skopje','Sarajevo':'Sarajevo',
 'Istanbul':'Istanbul','Antalya':'Antalya','Dalaman':'Dalaman','Bodrum':'Bodrum','Izmir':'Izmir','Ankara':'Ankara','Larnaca':'Larnaka','Paphos':'Pafos','Luqa':'Malta','Valletta':'Malta','Kyiv':'Kyjev','Kiev':'Kyjev','Moscow':'Moskva','Saint Petersburg':'Petrohrad','St. Petersburg':'Petrohrad',
 'Tel Aviv':'Tel Aviv','Tel Aviv Yafo':'Tel Aviv','Dubai':'Dubaj','Abu Dhabi':'Abú Dhabí','Doha':'Dauhá','Muscat':'Maskat','Amman':'Ammán','Aqaba':'Akaba','Cairo':'Káhira','Hurghada':'Hurghada','Sharm el-Sheikh':'Šarm aš-Šajch','Sharm El Sheikh':'Šarm aš-Šajch','Marsa Alam':'Marsa Alam','Luxor':'Luxor',
 'Marrakech':'Marrákeš','Marrakesh':'Marrákeš','Agadir':'Agadír','Casablanca':'Casablanca','Tunis':'Tunis','Monastir':'Monastir','Djerba':'Djerba','Cape Town':'Kapské Město','Johannesburg':'Johannesburg','Nairobi':'Nairobi','Mombasa':'Mombasa','Zanzibar':'Zanzibar','Victoria':'Seychely','Mahe Island':'Seychely','Port Louis':'Mauricius','Plaine Magnien':'Mauricius',
 'Bangkok':'Bangkok','Phuket':'Phuket','Krabi':'Krabi','Chiang Mai':'Čiang Mai','Ko Samui':'Koh Samui','Singapore':'Singapur','Kuala Lumpur':'Kuala Lumpur','Sepang':'Kuala Lumpur','Penang':'Penang','Bali':'Bali','Denpasar':'Bali','Denpasar-Bali Island':'Bali','Jakarta':'Jakarta',
 'Hanoi':'Hanoj','Ho Chi Minh City':'Ho Či Minovo Město','Da Nang':'Da Nang','Phu Quoc':'Phu Quoc','Phu Quoc Island':'Phu Quoc','Nha Trang':'Nha Trang','Siem Reap':'Siem Reap','Phnom Penh':'Phnompenh',
 'Male':'Male (Maledivy)','Malé':'Male (Maledivy)','Colombo':'Kolombo','Katunayake':'Kolombo','Delhi':'Dillí','New Delhi':'Dillí','Mumbai':'Bombaj','Goa':'Goa','Kathmandu':'Káthmándú',
 'Beijing':'Peking','Shanghai':'Šanghaj','Hong Kong':'Hongkong','Taipei':'Tchaj-pej','Seoul':'Soul','Tokyo':'Tokio','Osaka':'Ósaka','Manila':'Manila',
 'Sydney':'Sydney','Melbourne':'Melbourne','Brisbane':'Brisbane','Perth':'Perth','Cairns':'Cairns','Auckland':'Auckland','Christchurch':'Christchurch','Queenstown':'Queenstown','Papeete':'Tahiti','Nadi':'Fidži',
 'New York':'New York','Newark':'Newark (New York)','Los Angeles':'Los Angeles','San Francisco':'San Francisco','Las Vegas':'Las Vegas','Miami':'Miami','Orlando':'Orlando','Chicago':'Chicago','Boston':'Boston','Washington':'Washington','Seattle':'Seattle','Honolulu':'Honolulu',
 'Toronto':'Toronto','Montreal':'Montreal','Vancouver':'Vancouver','Mexico City':'Ciudad de México','Cancún':'Cancún','Cancun':'Cancún','Havana':'Havana','Varadero':'Varadero','Punta Cana':'Punta Cana','Rio De Janeiro':'Rio de Janeiro','Rio de Janeiro':'Rio de Janeiro','São Paulo':'São Paulo','Sao Paulo':'São Paulo','Buenos Aires':'Buenos Aires','Lima':'Lima','Cusco':'Cusco','Santiago':'Santiago de Chile','Bogota':'Bogotá','Bogotá':'Bogotá','Quito':'Quito','San José':'San José','Panama City':'Panama',
 'Tenerife':'Tenerife','Santa Cruz de Tenerife':'Tenerife','Granadilla de Abona':'Tenerife','Las Palmas':'Gran Canaria','Las Palmas de Gran Canaria':'Gran Canaria','Telde':'Gran Canaria','Arrecife':'Lanzarote','Puerto del Rosario':'Fuerteventura','El Matorral':'Fuerteventura',
}
continent = {'AF':'Afrika','AN':'Antarktida','AS':'Asie','EU':'Evropa','NA':'Severní Amerika','SA':'Jižní Amerika','OC':'Austrálie a Oceánie'}
m = json.load(open(D+'mwgg.json'))
tz_by_icao = {k:v['tz'] for k,v in m.items() if v.get('tz')}
tz_by_iata = {v['iata']:v['tz'] for v in m.values() if v.get('iata') and v.get('tz')}
country_tz = collections.defaultdict(collections.Counter)
for v in m.values():
    if v.get('tz'): country_tz[v['country']][v['tz']] += 1
rows=[]; cont_by_cc={}
seen=set()
for r in csv.DictReader(open(D+'airports.csv', encoding='utf-8')):
    iata=r['iata_code'].strip()
    if not iata or len(iata)!=3 or iata in seen: continue
    if r['scheduled_service']!='yes' or r['type'] not in ('large_airport','medium_airport'): continue
    cc=r['iso_country']
    tz = tz_by_icao.get(r['icao_code']) or tz_by_icao.get(r['ident']) or tz_by_iata.get(iata)
    if not tz and country_tz[cc]: tz = country_tz[cc].most_common(1)[0][0]
    if not tz: continue
    city = (r['municipality'] or r['name']).strip()
    city = cs_city.get(city, city)
    seen.add(iata)
    cont_by_cc.setdefault(cc, r['continent'])
    rows.append((iata, city.replace('|','/'), cc, round(float(r['latitude_deg']),3), round(float(r['longitude_deg']),3), tz, r['type']=='large_airport'))
tzs = sorted({x[5] for x in rows}); ti={t:i for i,t in enumerate(tzs)}
rows.sort(key=lambda x:(not x[6], x[0]))
c = json.load(open(D+'countries.json'))
countries={}
for k in c:
    cc=k['cca2']; cur=list(k.get('currencies',{}).keys())
    name=k['translations'].get('ces',{}).get('common', k['name']['common'])
    countries[cc]=[name, cur[0] if cur else '', continent.get(cont_by_cc.get(cc,''), ''), k['latlng'][0] if k.get('latlng') else 0, k['latlng'][1] if k.get('latlng') else 0]
with open(OUT+'/airports-data.ts','w',encoding='utf-8') as f:
    f.write('// Vygenerováno z OurAirports + mwgg/Airports (tools/gen_places.py). Neupravovat ručně.\n')
    f.write('// Letiště s pravidelnými lety: IATA|město|země|šířka|délka|index časového pásma\n')
    f.write('export const TIMEZONES = '+json.dumps(tzs)+';\n')
    f.write('export const AIRPORTS_RAW = '+json.dumps('\n'.join(f'{a}|{b}|{cc}|{la}|{lo}|{ti[t]}' for a,b,cc,la,lo,t,_ in rows), ensure_ascii=False)+';\n')
with open(OUT+'/countries-data.ts','w',encoding='utf-8') as f:
    f.write('// Vygenerováno z mledoze/countries (tools/gen_places.py). Neupravovat ručně.\n')
    f.write('// kód: [český název, měna, kontinent, šířka, délka]\n')
    f.write('export const COUNTRIES: Record<string, [string, string, string, number, number]> = '+json.dumps(countries, ensure_ascii=False)+';\n')
print(len(rows), 'airports', len(tzs), 'tz', len(countries), 'countries')
