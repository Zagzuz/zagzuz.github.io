"""JR West local stopping patterns. Each row pairs an N02 station with its plate."""

OPERATOR = "西日本旅客鉄道"
SEED = 20241231

# N02 line, passenger service, stops. Repeat the starting stop to close a loop.
# A stop pair is usable only when confirmed by continuous N02 rail sections.
LINES = [
    ("大阪環状線", "Osaka Loop", """
大阪 Osaka
天満 Temma
桜ノ宮 Sakuranomiya
京橋 Kyobashi
大阪城公園 Osakajokoen
森ノ宮 Morinomiya
玉造 Tamatsukuri
鶴橋 Tsuruhashi
桃谷 Momodani
寺田町 Teradacho
天王寺 Tennoji
新今宮 Shin-Imamiya
今宮 Imamiya
芦原橋 Ashiharabashi
大正 Taisho
弁天町 Bentencho
西九条 Nishikujo
野田 Noda
福島 Fukushima
大阪 Osaka
"""),
    ("東海道線", "JR Kyoto", """
京都 Kyoto
西大路 Nishioji
桂川 Katsuragawa
向日町 Mukomachi
長岡京 Nagaokakyo
山崎 Yamazaki
島本 Shimamoto
高槻 Takatsuki
摂津富田 Settsu-Tonda
JR総持寺 JR-Sojiji
茨木 Ibaraki
千里丘 Senrioka
岸辺 Kishibe
吹田 Suita
東淀川 Higashi-Yodogawa
新大阪 Shin-Osaka
大阪 Osaka
"""),
    ("東海道線", "JR Kobe", """
大阪 Osaka
塚本 Tsukamoto
尼崎 Amagasaki
立花 Tachibana
甲子園口 Koshienguchi
西宮 Nishinomiya
さくら夙川 Sakurashukugawa
芦屋 Ashiya
甲南山手 Konan-Yamate
摂津本山 Settsu-Motoyama
住吉 Sumiyoshi
六甲道 Rokkomichi
摩耶 Maya
灘 Nada
三ノ宮 Sannomiya
元町 Motomachi
神戸 Kobe
"""),
    ("山陽線", "JR Kobe", """
神戸 Kobe
兵庫 Hyogo
新長田 Shin-Nagata
鷹取 Takatori
須磨海浜公園 Sumakaihinkoen
須磨 Suma
塩屋 Shioya
垂水 Tarumi
舞子 Maiko
朝霧 Asagiri
明石 Akashi
西明石 Nishi-Akashi
"""),
    ("JR東西線", "JR Tozai", """
尼崎 Amagasaki
加島 Kashima
御幣島 Mitejima
海老江 Ebie
新福島 Shin-Fukushima
北新地 Kitashinchi
大阪天満宮 Osakatemmangu
大阪城北詰 Osakajokitazume
京橋 Kyobashi
"""),
    ("桜島線", "JR Yumesaki", """
西九条 Nishikujo
安治川口 Ajikawaguchi
ユニバーサルシティ Universal City
桜島 Sakurajima
"""),
    ("おおさか東線", "Osaka Higashi", """
新大阪 Shin-Osaka
南吹田 Minami-Suita
JR淡路 JR-Awaji
城北公園通 Shirokitakoendori
JR野江 JR-Noe
鴫野 Shigino
放出 Hanaten
高井田中央 Takaida-Chuo
JR河内永和 JR-Kawachi-Eiwa
JR俊徳道 JR-Shuntokumichi
JR長瀬 JR-Nagase
衣摺加美北 Kizuri-Kamikita
新加美 Shin-Kami
久宝寺 Kyuhoji
"""),
    ("片町線", "Gakkentoshi", """
京橋 Kyobashi
鴫野 Shigino
放出 Hanaten
徳庵 Tokuan
鴻池新田 Konoikeshinden
住道 Suminodo
野崎 Nozaki
四条畷 Shijonawate
忍ヶ丘 Shinobugaoka
寝屋川公園 Neyagawakoen
星田 Hoshida
河内磐船 Kawachi-Iwafune
津田 Tsuda
藤阪 Fujisaka
長尾 Nagao
松井山手 Matsuiyamate
大住 Osumi
京田辺 Kyotanabe
同志社前 Doshishamae
JR三山木 JR-Miyamaki
下狛 Shimokoma
祝園 Hosono
西木津 Nishi-Kizu
木津 Kizu
"""),
    ("奈良線", "Nara", """
京都 Kyoto
東福寺 Tofukuji
稲荷 Inari
JR藤森 JR-Fujinomori
桃山 Momoyama
六地蔵 Rokujizo
木幡 Kohata
黄檗 Obaku
宇治 Uji
JR小倉 JR-Ogura
新田 Shinden
城陽 Joyo
長池 Nagaike
山城青谷 Yamashiro-Aodani
山城多賀 Yamashiro-Taga
玉水 Tamamizu
棚倉 Tanakura
上狛 Kamikoma
木津 Kizu
"""),
    ("関西線", "Yamatoji", """
JR難波 JR-Namba
今宮 Imamiya
新今宮 Shin-Imamiya
天王寺 Tennoji
東部市場前 Tobushijomae
平野 Hirano
加美 Kami
久宝寺 Kyuhoji
八尾 Yao
志紀 Shiki
柏原 Kashiwara
高井田 Takaida
河内堅上 Kawachi-Katakami
三郷 Sango
王寺 Oji
法隆寺 Horyuji
大和小泉 Yamato-Koizumi
郡山 Koriyama
奈良 Nara
平城山 Narayama
木津 Kizu
"""),
    ("山陰線", "Sagano", """
京都 Kyoto
梅小路京都西 Umekoji-Kyotonishi
丹波口 Tambaguchi
二条 Nijo
円町 Emmachi
花園 Hanazono
太秦 Uzumasa
嵯峨嵐山 Saga-Arashiyama
保津峡 Hozukyo
馬堀 Umahori
亀岡 Kameoka
"""),
]
