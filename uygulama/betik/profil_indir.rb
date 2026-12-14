# App Store Connect API ile adı verilen etkin dağıtım profilini indirir (CI; ek gizli değer gerekmez).
# Kullanım: ruby profil_indir.rb <AuthKey.p8> <KEY_ID> <ISSUER_ID> "<Profil adı>" <çıktı.mobileprovision>
require 'jwt'
require 'net/http'
require 'json'
require 'base64'
require 'openssl'

p8, kid, iss, ad, cikti = ARGV
anahtar = OpenSSL::PKey::EC.new(File.read(p8))
simdi = Time.now.to_i
jeton = JWT.encode({ iss: iss, iat: simdi - 60, exp: simdi + 600, aud: 'appstoreconnect-v1' },
                   anahtar, 'ES256', { kid: kid, typ: 'JWT' })
sorgu = URI.encode_www_form('filter[name]' => ad, 'filter[profileState]' => 'ACTIVE', 'limit' => '10')
uri = URI("https://api.appstoreconnect.apple.com/v1/profiles?#{sorgu}")
istek = Net::HTTP::Get.new(uri, 'Authorization' => "Bearer #{jeton}")
yanit = Net::HTTP.start(uri.host, uri.port, use_ssl: true) { |h| h.request(istek) }
abort("Profil sorgusu #{yanit.code}: #{yanit.body[0, 300]}") unless yanit.code == '200'
p = JSON.parse(yanit.body)['data'].find { |x| x['attributes']['name'] == ad } or abort("Profil yok: #{ad}")
File.binwrite(cikti, Base64.decode64(p['attributes']['profileContent']))
puts "Profil indirildi: #{ad} (#{p['attributes']['uuid']}, bitiş #{p['attributes']['expirationDate'][0, 10]})"
