import type { Course } from '../types'
import { normalizeCourse } from './normalize'

/** The phrases every traveller needs, in this order for every language */
export const MEANINGS = [
  'Hello',
  'Goodbye',
  'Please',
  'Thank you',
  'Yes',
  'No',
  'Excuse me / Sorry',
  'Do you speak English?',
  'How much is it?',
  'Where is the toilet?',
  "I don't understand",
  'The bill, please',
  'Where is the station?',
  'Help!',
  'Good night',
  'A coffee, please',
  'A table for two, please',
  'The menu, please',
  'Can I pay by card?',
  'Water, please',
  'It tastes delicious',
  'One ticket, please',
  'What time does the train leave?',
  'On the left',
  'On the right',
  'Cheers!',
  'Can you help me?',
]

export interface Language {
  id: string
  name: string
  flag: string
  /** Speech code so the phone reads the phrase in the right voice */
  lang: string
  /** False for scripts like Japanese, where we show the pronunciation next to the phrase */
  latin: boolean
  /** [phrase, easy pronunciation] for each of the meanings */
  entries: [string, string][]
}

export const LANGUAGES: Language[] = [
  {
    id: 'es', name: 'Spanish', flag: '🇪🇸', lang: 'es-ES', latin: true,
    entries: [['Hola', 'OH-lah'], ['Adiós', 'ah-dee-OHS'], ['Por favor', 'por fah-BOR'], ['Gracias', 'GRAH-see-ahs'], ['Sí', 'see'], ['No', 'noh'], ['Perdón', 'per-DOHN'], ['¿Habla inglés?', 'AH-blah een-GLEHS'], ['¿Cuánto cuesta?', 'KWAN-toh KWEHS-tah'], ['¿Dónde está el baño?', 'DOHN-deh ehs-TAH el BAH-nyoh'], ['No entiendo', 'noh ehn-TYEHN-doh'], ['La cuenta, por favor', 'lah KWEN-tah por fah-BOR'], ['¿Dónde está la estación?', 'DOHN-deh ehs-TAH lah ehs-tah-SYOHN'], ['¡Ayuda!', 'ah-YOO-dah'], ['Buenas noches', 'BWEH-nahs NOH-chehs'], ['Un café, por favor', 'oon kah-FEH por fah-BOR'], ['Una mesa para dos, por favor', 'OO-nah MEH-sah PAH-rah dohs por fah-BOR'], ['La carta, por favor', 'lah KAR-tah por fah-BOR'], ['¿Puedo pagar con tarjeta?', 'PWEH-doh pah-GAR kohn tar-HEH-tah'], ['Agua, por favor', 'AH-gwah por fah-BOR'], ['Está delicioso', 'ehs-TAH deh-lee-see-OH-soh'], ['Un billete, por favor', 'oon bee-YEH-teh por fah-BOR'], ['¿A qué hora sale el tren?', 'ah keh OH-rah SAH-leh el trehn'], ['A la izquierda', 'ah lah ees-KYEHR-dah'], ['A la derecha', 'ah lah deh-REH-chah'], ['¡Salud!', 'sah-LOOD'], ['¿Puede ayudarme?', 'PWEH-deh ah-yoo-DAR-meh']],
  },
  {
    id: 'fr', name: 'French', flag: '🇫🇷', lang: 'fr-FR', latin: true,
    entries: [['Bonjour', 'bon-ZHOOR'], ['Au revoir', 'oh ruh-VWAHR'], ["S'il vous plaît", 'seel voo PLEH'], ['Merci', 'mehr-SEE'], ['Oui', 'wee'], ['Non', 'noh'], ['Excusez-moi', 'ex-kew-zay MWAH'], ['Parlez-vous anglais ?', 'par-lay VOO ahn-GLEH'], ["C'est combien ?", 'say kom-BYAN'], ['Où sont les toilettes ?', 'oo son lay twah-LET'], ['Je ne comprends pas', 'zhuh nuh kom-PRAHN pah'], ["L'addition, s'il vous plaît", 'lah-dee-SYON seel voo PLEH'], ['Où est la gare ?', 'oo eh lah GAR'], ['Au secours !', 'oh suh-KOOR'], ['Bonne nuit', 'bun NWEE'], ["Un café, s'il vous plaît", 'uhn kah-FAY seel voo PLEH'], ["Une table pour deux, s'il vous plaît", 'oon TAH-bluh poor DUH seel voo PLEH'], ["La carte, s'il vous plaît", 'lah KART seel voo PLEH'], ['Je peux payer par carte ?', 'zhuh puh pay-AY par KART'], ["De l'eau, s'il vous plaît", 'duh LOH seel voo PLEH'], ["C'est délicieux", 'say day-lee-SYUH'], ["Un billet, s'il vous plaît", 'uhn bee-YAY seel voo PLEH'], ['À quelle heure part le train ?', 'ah kel UR par luh TRAN'], ['À gauche', 'ah GOHSH'], ['À droite', 'ah DRWAHT'], ['Santé !', 'sahn-TAY'], ["Pouvez-vous m'aider ?", 'poo-vay VOO may-DAY']],
  },
  {
    id: 'it', name: 'Italian', flag: '🇮🇹', lang: 'it-IT', latin: true,
    entries: [['Buongiorno', 'bwon-JOR-noh'], ['Arrivederci', 'ah-ree-veh-DER-chee'], ['Per favore', 'per fah-VOH-reh'], ['Grazie', 'GRAHT-see-eh'], ['Sì', 'see'], ['No', 'noh'], ['Scusi', 'SKOO-zee'], ['Parla inglese?', 'PAR-lah een-GLEH-zeh'], ['Quanto costa?', 'KWAN-toh KOH-stah'], ["Dov'è il bagno?", 'doh-VEH eel BAH-nyoh'], ['Non capisco', 'non kah-PEE-skoh'], ['Il conto, per favore', 'eel KON-toh per fah-VOH-reh'], ["Dov'è la stazione?", 'doh-VEH lah stah-TSYOH-neh'], ['Aiuto!', 'ah-YOO-toh'], ['Buonanotte', 'bwoh-nah-NOT-teh'], ['Un caffè, per favore', 'oon kahf-FEH per fah-VOH-reh'], ['Un tavolo per due, per favore', 'oon TAH-voh-loh per DOO-eh per fah-VOH-reh'], ['Il menù, per favore', 'eel meh-NOO per fah-VOH-reh'], ['Posso pagare con la carta?', 'POHS-soh pah-GAH-reh kohn lah KAR-tah'], ["Dell'acqua, per favore", 'dehl-LAH-kwah per fah-VOH-reh'], ['È delizioso', 'eh deh-lee-TSYOH-zoh'], ['Un biglietto, per favore', 'oon bee-LYEHT-toh per fah-VOH-reh'], ['A che ora parte il treno?', 'ah keh OH-rah PAR-teh eel TREH-noh'], ['A sinistra', 'ah see-NEES-trah'], ['A destra', 'ah DEHS-trah'], ['Salute!', 'sah-LOO-teh'], ['Può aiutarmi?', 'pwoh ah-yoo-TAR-mee']],
  },
  {
    id: 'de', name: 'German', flag: '🇩🇪', lang: 'de-DE', latin: true,
    entries: [['Hallo', 'HAH-loh'], ['Auf Wiedersehen', 'owf VEE-der-zay-en'], ['Bitte', 'BIT-teh'], ['Danke', 'DAHN-keh'], ['Ja', 'yah'], ['Nein', 'nine'], ['Entschuldigung', 'ent-SHOOL-dee-goong'], ['Sprechen Sie Englisch?', 'SHPREH-khen zee ENG-lish'], ['Wie viel kostet das?', 'vee FEEL KOS-tet dahs'], ['Wo ist die Toilette?', 'voh ist dee toy-LET-teh'], ['Ich verstehe nicht', 'ikh fer-SHTAY-eh nikht'], ['Die Rechnung, bitte', 'dee REKH-noong BIT-teh'], ['Wo ist der Bahnhof?', 'voh ist dair BAHN-hohf'], ['Hilfe!', 'HIL-feh'], ['Gute Nacht', 'GOO-teh nakht'], ['Einen Kaffee, bitte', 'EYE-nen KAH-fay BIT-teh'], ['Einen Tisch für zwei, bitte', 'EYE-nen tish foor TSVYE BIT-teh'], ['Die Speisekarte, bitte', 'dee SHPY-zeh-kar-teh BIT-teh'], ['Kann ich mit Karte zahlen?', 'kahn ikh mit KAR-teh TSAH-len'], ['Ein Wasser, bitte', 'ine VAH-ser BIT-teh'], ['Es schmeckt sehr gut', 'ess SHMEKT zair GOOT'], ['Eine Fahrkarte, bitte', 'EYE-neh FAR-kar-teh BIT-teh'], ['Wann fährt der Zug ab?', 'vahn FAIRT dair tsook AHP'], ['Links', 'links'], ['Rechts', 'rekhts'], ['Prost!', 'prohst'], ['Können Sie mir helfen?', 'KUR-nen zee meer HEL-fen']],
  },
  {
    id: 'pt', name: 'Portuguese', flag: '🇧🇷', lang: 'pt-BR', latin: true,
    entries: [['Olá', 'oh-LAH'], ['Tchau', 'chow'], ['Por favor', 'por fah-VOR'], ['Obrigado / Obrigada', 'oh-bree-GAH-doh / oh-bree-GAH-dah'], ['Sim', 'seem'], ['Não', 'nowng'], ['Desculpe', 'dess-KOOL-peh'], ['Você fala inglês?', 'voh-SEH FAH-lah een-GLEHS'], ['Quanto custa?', 'KWAN-too KOOS-tah'], ['Onde fica o banheiro?', 'ON-jee FEE-kah oo bah-NYAY-roo'], ['Não entendo', 'nowng ayn-TEN-doo'], ['A conta, por favor', 'ah KON-tah por fah-VOR'], ['Onde fica a estação?', 'ON-jee FEE-kah ah ess-tah-SOWNG'], ['Socorro!', 'soh-KOH-hoo'], ['Boa noite', 'BOH-ah NOY-chee'], ['Um café, por favor', 'oong kah-FEH por fah-VOR'], ['Uma mesa para dois, por favor', 'OO-mah MEH-zah PAH-rah doysh por fah-VOR'], ['O cardápio, por favor', 'oo kar-DAH-pyoo por fah-VOR'], ['Posso pagar com cartão?', 'POH-soo pah-GAR kohng kar-TOWNG'], ['Uma água, por favor', 'OO-mah AH-gwah por fah-VOR'], ['Está delicioso', 'ess-TAH deh-lee-see-OH-zoo'], ['Uma passagem, por favor', 'OO-mah pah-SAH-zhayng por fah-VOR'], ['A que horas sai o trem?', 'ah kee OH-rahs sigh oo trayng'], ['À esquerda', 'ah ess-KEHR-dah'], ['À direita', 'ah jee-RAY-tah'], ['Saúde!', 'sah-OO-jee'], ['Pode me ajudar?', 'POH-jee mee ah-zhoo-DAR']],
  },
  {
    id: 'nl', name: 'Dutch', flag: '🇳🇱', lang: 'nl-NL', latin: true,
    entries: [['Hallo', 'HAH-loh'], ['Tot ziens', 'tot ZEENS'], ['Alstublieft', 'AHL-stoo-bleeft'], ['Dank u wel', 'dahnk oo VEL'], ['Ja', 'yah'], ['Nee', 'nay'], ['Pardon', 'par-DON'], ['Spreekt u Engels?', 'spraykt oo ENG-els'], ['Hoeveel kost het?', 'hoo-VAYL kost het'], ['Waar is het toilet?', 'vahr iss het twah-LET'], ['Ik begrijp het niet', 'ik beh-GRAIP het neet'], ['De rekening, alstublieft', 'duh RAY-keh-ning AHL-stoo-bleeft'], ['Waar is het station?', 'vahr iss het stah-SHON'], ['Help!', 'help'], ['Welterusten', 'VEL-teh-RUS-ten'], ['Een koffie, alstublieft', 'un KOF-ee ahl-stoo-BLEEFT'], ['Een tafel voor twee, alstublieft', 'un TAH-fel vohr TVAY ahl-stoo-BLEEFT'], ['De menukaart, alstublieft', 'duh muh-NOO-kart ahl-stoo-BLEEFT'], ['Kan ik met kaart betalen?', 'kahn ik met KART buh-TAH-len'], ['Een water, alstublieft', 'un VAH-ter ahl-stoo-BLEEFT'], ['Het is heerlijk', 'het iss HAIR-luk'], ['Een kaartje, alstublieft', 'un KART-yuh ahl-stoo-BLEEFT'], ['Hoe laat vertrekt de trein?', 'hoo laht vur-TREKT duh trine'], ['Links', 'links'], ['Rechts', 'rekhts'], ['Proost!', 'prohst'], ['Kunt u mij helpen?', 'kunt oo my HEL-pun']],
  },
  {
    id: 'el', name: 'Greek', flag: '🇬🇷', lang: 'el-GR', latin: false,
    entries: [['Γεια σας', 'YAH sas'], ['Αντίο', 'an-DEE-oh'], ['Παρακαλώ', 'pah-rah-kah-LOH'], ['Ευχαριστώ', 'ef-hah-ree-STOH'], ['Ναι', 'neh'], ['Όχι', 'OH-hee'], ['Συγγνώμη', 'see-GHNOH-mee'], ['Μιλάτε αγγλικά;', 'mee-LAH-teh ahng-lee-KAH'], ['Πόσο κάνει;', 'POH-soh KAH-nee'], ['Πού είναι η τουαλέτα;', 'poo EE-neh ee too-ah-LEH-tah'], ['Δεν καταλαβαίνω', 'then kah-tah-lah-VEH-no'], ['Τον λογαριασμό, παρακαλώ', 'ton lo-ghah-ree-az-MOH pah-rah-kah-LOH'], ['Πού είναι ο σταθμός;', 'poo EE-neh o stath-MOS'], ['Βοήθεια!', 'voh-EE-thee-ah'], ['Καληνύχτα', 'kah-lee-NEEKH-tah'], ['Έναν καφέ, παρακαλώ', 'EH-nahn kah-FEH pah-rah-kah-LOH'], ['Ένα τραπέζι για δύο, παρακαλώ', 'EH-nah trah-PEH-zee yah THEE-oh pah-rah-kah-LOH'], ['Τον κατάλογο, παρακαλώ', 'ton kah-TAH-loh-goh pah-rah-kah-LOH'], ['Μπορώ να πληρώσω με κάρτα;', 'boh-ROH nah plee-ROH-soh meh KAR-tah'], ['Νερό, παρακαλώ', 'neh-ROH pah-rah-kah-LOH'], ['Είναι νόστιμο', 'EE-neh NOH-stee-moh'], ['Ένα εισιτήριο, παρακαλώ', 'EH-nah ee-see-TEE-ree-oh pah-rah-kah-LOH'], ['Τι ώρα φεύγει το τρένο;', 'tee OH-rah FEV-yee toh TREH-noh'], ['Αριστερά', 'ah-ree-steh-RAH'], ['Δεξιά', 'thek-see-AH'], ['Στην υγειά μας!', 'steen ee-YAH mahs'], ['Μπορείτε να με βοηθήσετε;', 'boh-REE-teh nah meh voh-ee-THEE-seh-teh']],
  },
  {
    id: 'tr', name: 'Turkish', flag: '🇹🇷', lang: 'tr-TR', latin: true,
    entries: [['Merhaba', 'MEHR-hah-bah'], ['Hoşça kal', 'hosh-CHAH kahl'], ['Lütfen', 'LOOT-fen'], ['Teşekkür ederim', 'teh-shek-KOOR eh-deh-RIM'], ['Evet', 'EH-vet'], ['Hayır', 'HAH-yuhr'], ['Affedersiniz', 'AHF-feh-der-see-neez'], ['İngilizce biliyor musunuz?', 'in-gee-LEEZ-jeh bee-lee-YOR moo-soo-NOOZ'], ['Bu ne kadar?', 'boo neh kah-DAR'], ['Tuvalet nerede?', 'too-vah-LET NEH-reh-deh'], ['Anlamıyorum', 'AHN-lah-muh-yoh-room'], ['Hesap, lütfen', 'heh-SAHP LOOT-fen'], ['İstasyon nerede?', 'ee-stah-SYON NEH-reh-deh'], ['İmdat!', 'eem-DAHT'], ['İyi geceler', 'ee-YEE geh-jeh-LER'], ['Bir kahve, lütfen', 'beer kah-VEH LOOT-fen'], ['İki kişilik bir masa, lütfen', 'ee-KEE kee-shee-LEEK beer MAH-sah LOOT-fen'], ['Menü, lütfen', 'meh-NOO LOOT-fen'], ['Kartla ödeyebilir miyim?', 'KART-lah ur-deh-yeh-bee-LEER mee-yeem'], ['Su, lütfen', 'soo LOOT-fen'], ['Çok lezzetli', 'chok lez-zet-LEE'], ['Bir bilet, lütfen', 'beer bee-LET LOOT-fen'], ['Tren ne zaman kalkıyor?', 'tren neh zah-MAHN kahl-kuh-YOR'], ['Solda', 'sohl-DAH'], ['Sağda', 'SAH-dah'], ['Şerefe!', 'sheh-reh-FEH'], ['Bana yardım eder misiniz?', 'bah-NAH yar-DUHM eh-DEHR mee-see-neez']],
  },
  {
    id: 'ja', name: 'Japanese', flag: '🇯🇵', lang: 'ja-JP', latin: false,
    entries: [['こんにちは', 'kon-nee-chee-wah'], ['さようなら', 'sah-yoh-nah-rah'], ['お願いします', 'oh-neh-guy-shee-mas'], ['ありがとう', 'ah-ree-gah-toh'], ['はい', 'hai'], ['いいえ', 'ee-eh'], ['すみません', 'soo-mee-mah-sen'], ['英語を話せますか？', 'ay-go oh hah-nah-seh-mas kah'], ['いくらですか？', 'ee-koo-rah dess kah'], ['トイレはどこですか？', 'toy-reh wah doh-koh dess kah'], ['わかりません', 'wah-kah-ree-mah-sen'], ['お会計をお願いします', 'oh-kai-kay oh oh-neh-guy-shee-mas'], ['駅はどこですか？', 'eh-kee wah doh-koh dess kah'], ['助けて！', 'tah-soo-keh-teh'], ['おやすみなさい', 'oh-yah-soo-mee-nah-sai'], ['コーヒーをお願いします', 'koh-hee oh oh-neh-guy-shee-mas'], ['二人用の席をお願いします', 'foo-tah-ree-yoh noh seh-kee oh oh-neh-guy-shee-mas'], ['メニューをお願いします', 'meh-nyoo oh oh-neh-guy-shee-mas'], ['カードで払えますか？', 'kah-doh deh hah-rah-eh-mas kah'], ['お水をお願いします', 'oh-mee-zoo oh oh-neh-guy-shee-mas'], ['おいしいです', 'oy-shee dess'], ['切符を一枚お願いします', 'keep-poo oh ee-chee-my oh-neh-guy-shee-mas'], ['電車は何時に出ますか？', 'den-shah wah nan-jee nee deh-mas kah'], ['左です', 'hee-dah-ree dess'], ['右です', 'mee-gee dess'], ['乾杯！', 'kahn-pie'], ['手伝ってもらえますか？', 'teh-tsoo-dah-teh moh-rah-eh-mas kah']],
  },
  {
    id: 'zh', name: 'Mandarin', flag: '🇨🇳', lang: 'zh-CN', latin: false,
    entries: [['你好', 'nee how'], ['再见', 'dzai-jyen'], ['请', 'ching'], ['谢谢', 'shyeh-shyeh'], ['是', 'shir'], ['不是', 'boo shir'], ['对不起', 'dway-boo-chee'], ['你会说英语吗？', 'nee hway shwaw ying-yoo mah'], ['多少钱？', 'dwaw-shaow chyen'], ['厕所在哪里？', 'tsuh-swaw dzai nah-lee'], ['我不明白', 'waw boo ming-bye'], ['请买单', 'ching my dahn'], ['火车站在哪里？', 'hwaw-chuh-jahn dzai nah-lee'], ['救命！', 'jyoh-ming'], ['晚安', 'wahn-ahn'], ['请给我一杯咖啡', 'ching gay waw ee bay kah-fay'], ['请给我一张两人桌', 'ching gay waw ee jahng lyahng ren jwaw'], ['请给我菜单', 'ching gay waw tsy-dahn'], ['可以刷卡吗？', 'kuh-ee shwah kah mah'], ['请给我一杯水', 'ching gay waw ee bay shway'], ['很好吃', 'hun haow chir'], ['请给我一张票', 'ching gay waw ee jahng pyaow'], ['火车几点开？', 'hwaw-chuh jee dyen kye'], ['在左边', 'dzai dzwaw-byen'], ['在右边', 'dzai yo-byen'], ['干杯！', 'gahn bay'], ['你能帮我吗？', 'nee nung bahng waw mah']],
  },
  {
    id: 'ko', name: 'Korean', flag: '🇰🇷', lang: 'ko-KR', latin: false,
    entries: [['안녕하세요', 'ahn-nyeong-hah-seh-yo'], ['안녕히 계세요', 'ahn-nyeong-hee gyeh-seh-yo'], ['주세요', 'joo-seh-yo'], ['감사합니다', 'gam-sah-ham-nee-da'], ['네', 'neh'], ['아니요', 'ah-nee-yo'], ['죄송합니다', 'jwe-song-ham-nee-da'], ['영어 하세요?', 'yeong-eo hah-seh-yo'], ['얼마예요?', 'ul-ma-yeh-yo'], ['화장실이 어디예요?', 'hwah-jang-shil-ee uh-dee-yeh-yo'], ['이해 못 해요', 'ee-heh mot heh-yo'], ['계산서 주세요', 'gyeh-sahn-suh joo-seh-yo'], ['역이 어디예요?', 'yuh-gi uh-dee-yeh-yo'], ['도와주세요!', 'doh-wah-joo-seh-yo'], ['안녕히 주무세요', 'ahn-nyeong-hee joo-moo-seh-yo'], ['커피 주세요', 'kuh-pee joo-seh-yo'], ['두 명 자리 주세요', 'doo myung jah-ree joo-seh-yo'], ['메뉴판 주세요', 'meh-nyoo-pahn joo-seh-yo'], ['카드로 계산할 수 있어요?', 'kah-deu-roh gyeh-sahn-hal soo ee-ssuh-yo'], ['물 주세요', 'mool joo-seh-yo'], ['맛있어요', 'mah-shee-ssuh-yo'], ['표 한 장 주세요', 'pyo hahn jahng joo-seh-yo'], ['기차가 언제 출발해요?', 'gee-chah-gah un-jeh chool-bahl-heh-yo'], ['왼쪽이에요', 'wen-jjoh-gee-eh-yo'], ['오른쪽이에요', 'oh-reun-jjoh-gee-eh-yo'], ['건배!', 'gun-beh'], ['도와주시겠어요?', 'doh-wah-joo-shee-geh-ssuh-yo']],
  },
]

/**
 * Word by word meanings for the multi word phrases, by phrase index. Scripts
 * without spaces between words (Japanese, Mandarin) and Korean are left out.
 */
const GLOSSES: Record<string, Record<number, [string, string][]>> = {
  es: {
    2: [['Por', 'for'], ['favor', 'favour']],
    7: [['Habla', 'do you speak (polite)'], ['inglés', 'English']],
    8: [['Cuánto', 'how much'], ['cuesta', 'does it cost']],
    9: [['Dónde', 'where'], ['está', 'is'], ['el', 'the'], ['baño', 'bathroom']],
    10: [['No', 'not'], ['entiendo', 'I understand']],
    11: [['La cuenta', 'the bill'], ['por favor', 'please']],
    12: [['Dónde', 'where'], ['está', 'is'], ['la', 'the'], ['estación', 'station']],
    14: [['Buenas', 'good'], ['noches', 'nights']],
    16: [['Una mesa', 'a table'], ['para dos', 'for two'], ['por favor', 'please']],
    18: [['Puedo', 'can I'], ['pagar', 'pay'], ['con tarjeta', 'by card']],
    22: [['A qué hora', 'at what time'], ['sale', 'leaves'], ['el tren', 'the train']],
    26: [['Puede', 'can you (polite)'], ['ayudarme', 'help me']],
  },
  fr: {
    1: [['Au', 'until the'], ['revoir', 'seeing again']],
    2: [["S'il", 'if it'], ['vous', 'you'], ['plaît', 'pleases']],
    6: [['Excusez-moi', 'excuse me']],
    7: [['Parlez-vous', 'do you speak'], ['anglais', 'English']],
    8: [["C'est", 'it is'], ['combien', 'how much']],
    9: [['Où', 'where'], ['sont', 'are'], ['les', 'the'], ['toilettes', 'toilets']],
    10: [['Je', 'I'], ['ne', 'not (first part)'], ['comprends', 'understand'], ['pas', 'not (second part)']],
    11: [["L'addition", 'the bill'], ["s'il vous plaît", 'please']],
    12: [['Où', 'where'], ['est', 'is'], ['la', 'the'], ['gare', 'station']],
    14: [['Bonne', 'good'], ['nuit', 'night']],
    16: [['Une table', 'a table'], ['pour deux', 'for two'], ["s'il vous plaît", 'please']],
    18: [['Je peux', 'can I'], ['payer', 'pay'], ['par carte', 'by card']],
    22: [['À quelle heure', 'at what time'], ['part', 'leaves'], ['le train', 'the train']],
    26: [['Pouvez-vous', 'can you (polite)'], ["m'aider", 'help me']],
  },
  it: {
    2: [['Per', 'for'], ['favore', 'favour']],
    7: [['Parla', 'do you speak (polite)'], ['inglese', 'English']],
    8: [['Quanto', 'how much'], ['costa', 'does it cost']],
    9: [["Dov'è", 'where is'], ['il', 'the'], ['bagno', 'bathroom']],
    10: [['Non', 'not'], ['capisco', 'I understand']],
    11: [['Il conto', 'the bill'], ['per favore', 'please']],
    12: [["Dov'è", 'where is'], ['la', 'the'], ['stazione', 'station']],
    16: [['Un tavolo', 'a table'], ['per due', 'for two'], ['per favore', 'please']],
    18: [['Posso', 'can I'], ['pagare', 'pay'], ['con la carta', 'by card']],
    22: [['A che ora', 'at what time'], ['parte', 'leaves'], ['il treno', 'the train']],
    26: [['Può', 'can you (polite)'], ['aiutarmi', 'help me']],
  },
  de: {
    1: [['Auf', 'until'], ['Wiedersehen', 'seeing again']],
    7: [['Sprechen', 'speak'], ['Sie', 'you (polite)'], ['Englisch', 'English']],
    8: [['Wie viel', 'how much'], ['kostet', 'costs'], ['das', 'that']],
    9: [['Wo', 'where'], ['ist', 'is'], ['die', 'the'], ['Toilette', 'toilet']],
    10: [['Ich', 'I'], ['verstehe', 'understand'], ['nicht', 'not']],
    11: [['Die Rechnung', 'the bill'], ['bitte', 'please']],
    12: [['Wo', 'where'], ['ist', 'is'], ['der', 'the'], ['Bahnhof', 'station']],
    14: [['Gute', 'good'], ['Nacht', 'night']],
    16: [['Einen Tisch', 'a table'], ['für zwei', 'for two'], ['bitte', 'please']],
    17: [['Die Speisekarte', 'the menu'], ['bitte', 'please']],
    18: [['Kann ich', 'can I'], ['mit Karte', 'by card'], ['zahlen', 'pay']],
    20: [['Es schmeckt', 'it tastes'], ['sehr', 'very'], ['gut', 'good']],
    21: [['Eine Fahrkarte', 'a ticket'], ['bitte', 'please']],
    22: [['Wann', 'when'], ['fährt', 'goes'], ['der Zug', 'the train'], ['ab', 'off (completes the verb)']],
    26: [['Können Sie', 'can you (polite)'], ['mir', 'me'], ['helfen', 'help']],
  },
  pt: {
    2: [['Por', 'for'], ['favor', 'favour']],
    3: [['Obrigado', 'thank you (said by a man)'], ['Obrigada', 'thank you (said by a woman)']],
    7: [['Você', 'you'], ['fala', 'speak'], ['inglês', 'English']],
    8: [['Quanto', 'how much'], ['custa', 'does it cost']],
    9: [['Onde', 'where'], ['fica', 'is (located)'], ['o', 'the'], ['banheiro', 'bathroom']],
    10: [['Não', 'not'], ['entendo', 'I understand']],
    11: [['A conta', 'the bill'], ['por favor', 'please']],
    12: [['Onde', 'where'], ['fica', 'is (located)'], ['a', 'the'], ['estação', 'station']],
    14: [['Boa', 'good'], ['noite', 'night']],
    16: [['Uma mesa', 'a table'], ['para dois', 'for two'], ['por favor', 'please']],
    18: [['Posso', 'can I'], ['pagar', 'pay'], ['com cartão', 'by card']],
    22: [['A que horas', 'at what time'], ['sai', 'leaves'], ['o trem', 'the train']],
    26: [['Pode', 'can you'], ['me', 'me'], ['ajudar', 'help']],
  },
  nl: {
    1: [['Tot', 'until'], ['ziens', 'seeing']],
    3: [['Dank', 'thank'], ['u', 'you (polite)'], ['wel', 'very much']],
    7: [['Spreekt', 'speak'], ['u', 'you (polite)'], ['Engels', 'English']],
    8: [['Hoeveel', 'how much'], ['kost', 'costs'], ['het', 'it']],
    9: [['Waar', 'where'], ['is', 'is'], ['het', 'the'], ['toilet', 'toilet']],
    10: [['Ik', 'I'], ['begrijp', 'understand'], ['het', 'it'], ['niet', 'not']],
    11: [['De rekening', 'the bill'], ['alstublieft', 'please']],
    12: [['Waar', 'where'], ['is', 'is'], ['het', 'the'], ['station', 'station']],
    16: [['Een tafel', 'a table'], ['voor twee', 'for two'], ['alstublieft', 'please']],
    18: [['Kan ik', 'can I'], ['met kaart', 'by card'], ['betalen', 'pay']],
    22: [['Hoe laat', 'what time'], ['vertrekt', 'leaves'], ['de trein', 'the train']],
    26: [['Kunt u', 'can you (polite)'], ['mij', 'me'], ['helpen', 'help']],
  },
  tr: {
    1: [['Hoşça', 'pleasantly'], ['kal', 'stay']],
    3: [['Teşekkür', 'thanks'], ['ederim', 'I do']],
    7: [['İngilizce', 'English'], ['biliyor', 'know'], ['musunuz', 'do you (polite)']],
    8: [['Bu', 'this'], ['ne kadar', 'how much']],
    9: [['Tuvalet', 'toilet'], ['nerede', 'where']],
    11: [['Hesap', 'bill'], ['lütfen', 'please']],
    12: [['İstasyon', 'station'], ['nerede', 'where']],
    14: [['İyi', 'good'], ['geceler', 'nights']],
    16: [['İki kişilik', 'for two people'], ['bir masa', 'a table'], ['lütfen', 'please']],
    18: [['Kartla', 'by card'], ['ödeyebilir miyim', 'can I pay']],
    22: [['Tren', 'train'], ['ne zaman', 'when'], ['kalkıyor', 'leaves']],
    26: [['Bana', 'to me'], ['yardım eder misiniz', 'would you help (polite)']],
  },
  el: {
    0: [['Γεια', 'health (hello)'], ['σας', 'to you (polite)']],
    7: [['Μιλάτε', 'do you speak'], ['αγγλικά', 'English']],
    8: [['Πόσο', 'how much'], ['κάνει', 'does it cost']],
    9: [['Πού', 'where'], ['είναι', 'is'], ['η', 'the'], ['τουαλέτα', 'toilet']],
    10: [['Δεν', 'not'], ['καταλαβαίνω', 'I understand']],
    11: [['Τον λογαριασμό', 'the bill'], ['παρακαλώ', 'please']],
    12: [['Πού', 'where'], ['είναι', 'is'], ['ο', 'the'], ['σταθμός', 'station']],
    16: [['Ένα τραπέζι', 'a table'], ['για δύο', 'for two'], ['παρακαλώ', 'please']],
    18: [['Μπορώ', 'can I'], ['να πληρώσω', 'pay'], ['με κάρτα', 'by card']],
    22: [['Τι ώρα', 'what time'], ['φεύγει', 'leaves'], ['το τρένο', 'the train']],
    26: [['Μπορείτε', 'can you (polite)'], ['να με βοηθήσετε', 'help me']],
  },
}

/** Everyday moments for the "what would you say?" questions, by phrase index */
const SITUATIONS = [
  'You walk into a small shop. What do you say first?',
  'You are leaving a café after paying. What do you say?',
  'You are ordering a coffee and want to sound polite. What do you add?',
  'A stranger has just given you directions. What do you say?',
  'The waiter asks if you would like the bill. You would. What do you say?',
  'Someone offers you a menu you do not need. What do you say?',
  'You need to squeeze past someone on a busy train. What do you say?',
  'You are lost and want to check whether someone can help in English. What do you ask?',
  'You like a scarf at a market stall. What do you ask the seller?',
  'You are in a restaurant and need the toilet. What do you ask?',
  'Someone is speaking fast and you cannot follow. What do you say?',
  'You have finished your meal and want to pay. What do you say?',
  'You need to catch a train and cannot find the station. What do you ask?',
  'You are in real trouble and need people nearby to come. What do you shout?',
  'You are saying goodnight to your host before bed. What do you say?',
  'You step up to the counter and want something hot to drink. What do you say?',
  'You and a friend walk into a busy restaurant. What do you ask for?',
  'You have sat down and want to see what there is to eat. What do you say?',
  'You have no cash left. What do you ask before you order?',
  'It is a hot day and you are thirsty. What do you ask for?',
  'The waiter asks how your food is. What do you say?',
  'You are at the station counter and want to travel. What do you ask for?',
  'You have your ticket but do not want to miss your train. What do you ask?',
  'Someone asks where the café is. It is not on the right, it is on the other side. What do you say?',
  'Someone asks where the café is. It is not on the left, it is on the other side. What do you say?',
  'Everyone at the table raises a glass. What do you say?',
  'Your ticket machine is stuck and a member of staff walks past. What do you ask?',
]

type Style = 'intro' | 'situation'

interface UnitPlan {
  title: string
  emoji: string
  description: string
  lessons: { title: string; emoji: string; idx: number[]; style: Style }[]
}

const UNITS: UnitPlan[] = [
  {
    title: 'Unit 1: Be polite',
    emoji: '🙂',
    description: 'Greet people and say thanks.',
    lessons: [
      { title: 'Hello and goodbye', emoji: '👋', idx: [0, 1], style: 'intro' },
      { title: 'Please and thank you', emoji: '🙏', idx: [2, 3], style: 'intro' },
      { title: 'Yes and no', emoji: '👍', idx: [4, 5], style: 'intro' },
      { title: 'Good night', emoji: '🌙', idx: [14, 1], style: 'intro' },
    ],
  },
  {
    title: 'Unit 2: Get by',
    emoji: '🧭',
    description: 'Ask for help, pay and find your way.',
    lessons: [
      { title: 'Excuse me', emoji: '🙋', idx: [6, 7], style: 'intro' },
      { title: 'Prices and toilets', emoji: '🚻', idx: [8, 9], style: 'intro' },
      { title: 'Lost and confused', emoji: '🧐', idx: [10, 12], style: 'intro' },
      { title: 'Paying and getting help', emoji: '🆘', idx: [11, 13], style: 'intro' },
    ],
  },
  {
    title: 'Unit 3: Eat and drink',
    emoji: '🍽️',
    description: 'Get a table, order and enjoy it.',
    lessons: [
      { title: 'At the table', emoji: '🍽️', idx: [16, 17], style: 'intro' },
      { title: 'Order a drink', emoji: '☕', idx: [15, 19], style: 'intro' },
      { title: 'Enjoy your meal', emoji: '🥂', idx: [20, 25], style: 'intro' },
      { title: 'Pay by card', emoji: '💳', idx: [18, 11], style: 'intro' },
    ],
  },
  {
    title: 'Unit 4: Get around',
    emoji: '🚆',
    description: 'Buy a ticket, catch it and follow directions.',
    lessons: [
      { title: 'Buy a ticket', emoji: '🚆', idx: [21, 22], style: 'intro' },
      { title: 'Left and right', emoji: '🧭', idx: [23, 24], style: 'intro' },
      { title: 'Ask a local', emoji: '🙋', idx: [26, 12], style: 'intro' },
    ],
  },
  {
    title: 'Unit 5: A day out',
    emoji: '🏙️',
    description: 'Use it all in real situations.',
    lessons: [
      { title: 'Lunch in town', emoji: '☕', idx: [16, 19, 20, 11, 18], style: 'situation' },
      { title: 'Catch the train', emoji: '🚆', idx: [6, 12, 21, 22, 26], style: 'situation' },
    ],
  },
]

export function languageLabel(lang: Language): string {
  return `${lang.name} for travellers`
}

const words = (s: string) => s.trim().split(/\s+/).length

/**
 * Phrases that sit close together in meaning, so wrong answers come from the
 * same neighbourhood as the right one: a greeting is up against other
 * greetings, a question against other questions, "help" against other
 * things you say when stuck.
 */
const RELATED: Record<number, number[]> = {
  0: [1, 14, 25],
  1: [0, 14],
  14: [0, 1],
  15: [19, 17, 21],
  16: [17, 15, 21],
  17: [16, 11, 15],
  18: [8, 26, 22],
  19: [15, 17, 11],
  20: [10, 25],
  21: [15, 17, 16],
  22: [12, 8, 18],
  23: [24],
  24: [23],
  25: [0, 3, 14],
  26: [7, 18, 12],
  2: [3, 6, 11],
  3: [2, 6, 11],
  6: [2, 3, 10, 7],
  11: [2, 3, 8],
  4: [5],
  5: [4],
  7: [8, 9, 12, 10],
  8: [7, 9, 12, 11],
  9: [7, 8, 12],
  12: [7, 8, 9],
  10: [13, 6, 7],
  13: [10, 6, 12],
}

const bigrams = (s: string) => {
  const t = s.toLowerCase().replace(/[^\p{L}]/gu, '')
  const out = new Set<string>()
  for (let k = 0; k < t.length - 1; k++) out.add(t.slice(k, k + 2))
  return out
}
const overlap = (a: string, b: string) => {
  const x = bigrams(a)
  let n = 0
  for (const g of bigrams(b)) if (x.has(g)) n++
  return n
}

/**
 * Wrong answers that look like the right one: the same family of phrase first,
 * then the closest in word count, length and spelling, so a full question is
 * never up against a one word answer and nothing gives the game away.
 */
export function similarIndexes(i: number, n: number, text: (j: number) => string, pool: number[] = MEANINGS.map((_, j) => j)): number[] {
  const t = text(i)
  const near = RELATED[i] ?? []
  const wt = words(t)
  const score = (j: number) => {
    const wc = words(text(j))
    // A full sentence is never up against a single word, and the other way round
    const mismatch = (wt >= 3 && wc <= 1) || (wt <= 1 && wc >= 4) ? 1000 : 0
    return mismatch + (near.includes(j) ? 0 : 100) + Math.abs(wc - wt) * 40 + Math.abs(text(j).length - t.length) - overlap(text(j), t) * 3
  }
  return pool
    .filter((j) => j !== i && text(j) !== t)
    .sort((a, b) => score(a) - score(b) || a - b)
    .slice(0, n)
}

/** Builds the ready made travel phrase course, with no AI and no file to import */
export function buildLanguageCourse(lang: Language): Course {
  const show = (i: number) => (lang.latin ? lang.entries[i][0] : `${lang.entries[i][0]} (${lang.entries[i][1]})`)
  const meaning = (i: number) => MEANINGS[i]
  const gloss = GLOSSES[lang.id] ?? {}
  const phrase = (i: number) => ({
    text: lang.entries[i][0],
    say: lang.entries[i][1],
    meaning: MEANINGS[i],
    words: (gloss[i] ?? []).map(([w, m]) => ({ w, m })),
  })
  const askMeaning = (i: number) => ({
    type: 'mcq', prompt: `What does ${show(i)} mean?`, options: [i, ...similarIndexes(i, 3, meaning)].map(meaning), answer: 0,
    explanation: `${show(i)} means "${MEANINGS[i]}".`,
  })
  const askPhrase = (i: number) => ({
    type: 'mcq', prompt: `How do you say "${MEANINGS[i]}" in ${lang.name}?`, options: [i, ...similarIndexes(i, 3, show)].map(show), answer: 0,
    explanation: `"${MEANINGS[i]}" is ${show(i)}.`,
  })
  const listen = (i: number) => ({
    type: 'mcq', prompt: 'Listen. What does it mean?', audio: lang.entries[i][0], options: [i, ...similarIndexes(i, 3, meaning)].map(meaning), answer: 0,
    explanation: `You heard ${show(i)}, which means "${MEANINGS[i]}".`,
  })
  const listenPick = (i: number) => ({
    type: 'mcq', prompt: 'Listen. Which phrase did you hear?', audio: lang.entries[i][0], options: [i, ...similarIndexes(i, 3, show)].map(show), answer: 0,
    explanation: `You heard ${show(i)}.`,
  })
  const situation = (i: number) => ({
    type: 'mcq', prompt: SITUATIONS[i], options: [i, ...similarIndexes(i, 3, show)].map(show), answer: 0,
    explanation: `${show(i)} means "${MEANINGS[i]}", which fits here.`,
  })
  const trueFalse = (i: number, honest: boolean) => {
    const [wrong] = similarIndexes(i, 1, meaning)
    return honest
      ? { type: 'tf', statement: `${show(i)} means "${MEANINGS[i]}".`, answer: true, explanation: `Yes, ${show(i)} means "${MEANINGS[i]}".` }
      : { type: 'tf', statement: `${show(i)} means "${MEANINGS[wrong]}".`, answer: false, explanation: `It actually means "${MEANINGS[i]}".` }
  }
  const cloze = (i: number) => ({
    type: 'cloze', sentence: `In ${lang.name}, "${MEANINGS[i]}" is ___.`, answer: show(i), distractors: similarIndexes(i, 3, show).map(show),
    explanation: `"${MEANINGS[i]}" is ${show(i)}.`,
  })
  const match = (idx: number[]) => {
    const set = [...new Set([...idx, ...similarIndexes(idx[0], 4, meaning)])].slice(0, 4)
    return { type: 'match', prompt: 'Match the pairs', pairs: set.map((i) => ({ left: MEANINGS[i], right: show(i) })) }
  }

  /** Rebuild the phrase from its words, when there are enough of them and they make up all of it */
  const build = (i: number) => {
    const parts = (gloss[i] ?? []).map(([w]) => w)
    const bare = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
    if (parts.length < 3 || bare(parts.join('')) !== bare(lang.entries[i][0])) return null
    return { type: 'order', prompt: `Build "${MEANINGS[i]}"`, items: parts, explanation: `${show(i)} means "${MEANINGS[i]}".` }
  }

  const exercisesFor = (idx: number[], style: Style) => {
    const [a, b] = idx
    const built = idx.map(build).filter((e) => e !== null)
    return style === 'intro'
      ? [askMeaning(a), listen(b), askPhrase(a), trueFalse(b, false), ...built, situation(b), listenPick(a), cloze(b), match(idx)]
      : [...idx.map(situation), ...built.slice(0, 2), listen(idx[idx.length - 1]), match(idx)]
  }

  const seen = new Set<number>()
  const raw = {
    title: languageLabel(lang),
    emoji: lang.flag,
    lang: lang.lang,
    summary: `Say the ${MEANINGS.length} phrases you need most when you visit a place that speaks ${lang.name}, then use them in real situations.`,
    units: UNITS.map((u) => ({
      title: u.title,
      emoji: u.emoji,
      description: u.description,
      lessons: u.lessons.map((l) => ({
        title: l.title,
        emoji: l.emoji,
        // The phrases are the lesson, so there are no teaching cards. Each one is shown once, the first time it comes up
        phrases: l.idx.filter((i) => !seen.has(i) && seen.add(i)).map(phrase),
        exercises: exercisesFor(l.idx, l.style),
      })),
    })),
  }
  return normalizeCourse(raw, { kind: 'language', label: languageLabel(lang) }, 'offline')
}
