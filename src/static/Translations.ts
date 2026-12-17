import type { TextOverrides } from '@/static/TextResources'

const KEYS = [
    'exportPNG',
    'decomposeToTable',
    'reset',
    'exportCSV',
    'other',
    'noLabel',
    'dataAsTable',
    'total',
    'noData',
    'somethingWentWrong',
    'noValue',
    'value',
    'name',
    'share',
    'filter',
    'copy',
    'copied',
    'copyFailed',
    'saveCsv',
    'close',
    'defaultImageName',
    'defaultTableName',
    'max',
] as const

function createTextOverrides(texts: string): TextOverrides {
    const values = texts.split('|')
    const overrides: TextOverrides = {}

    KEYS.forEach((key, index) => {
        overrides[key] = values[index]
    })

    return overrides
}

const TraditionalChinese = createTextOverrides('儲存為圖片...|以表格顯示...|重設|儲存為表格...|其他|（無標籤）|資料表格|總計|無資料|發生錯誤|（無值）|值|名稱|佔比|篩選...|複製|已複製|複製失敗|儲存為 CSV|關閉|圖表|表格|最大')

const Translations: Readonly<Record<string, TextOverrides>> = {
    fr: createTextOverrides('Enregistrer comme image...|Afficher sous forme de tableau...|Réinitialiser|Enregistrer comme tableau...|Autres|(Sans libellé)|Données sous forme de tableau|Total|Aucune donnée|Une erreur s\'est produite|(aucune valeur)|Valeur|Nom|Part|Filtrer...|Copier|Copié|Échec de la copie|Enregistrer en CSV|Fermer|graphique|tableau|Max'),

    de: createTextOverrides('Als Bild speichern...|Als Tabelle anzeigen...|Zurücksetzen|Als Tabelle speichern...|Sonstige|(Keine Bezeichnung)|Daten als Tabelle|Gesamt|Keine Daten|Etwas ist schiefgelaufen|(kein Wert)|Wert|Name|Anteil|Filtern...|Kopieren|Kopiert|Kopieren fehlgeschlagen|Als CSV speichern|Schließen|diagramm|tabelle|Max'),

    es: createTextOverrides('Guardar como imagen...|Mostrar como tabla...|Restablecer|Guardar como tabla...|Otros|(Sin etiqueta)|Datos como tabla|Total|Sin datos|Algo salió mal|(sin valor)|Valor|Nombre|Proporción|Filtrar...|Copiar|Copiado|Error al copiar|Guardar como CSV|Cerrar|grafico|tabla|Máx.'),

    pt: createTextOverrides('Salvar como imagem...|Mostrar como tabela...|Redefinir|Salvar como tabela...|Outros|(Sem rótulo)|Dados como tabela|Total|Sem dados|Algo deu errado|(sem valor)|Valor|Nome|Participação|Filtrar...|Copiar|Copiado|Falha ao copiar|Salvar como CSV|Fechar|grafico|tabela|Máx.'),

    zh: createTextOverrides('另存为图片...|显示为表格...|重置|另存为表格...|其他|（无标签）|数据表格|总计|无数据|出错了|（无值）|值|名称|占比|筛选...|复制|已复制|复制失败|另存为 CSV|关闭|图表|表格|最大'),

    'zh-hant': TraditionalChinese,

    'zh-tw': TraditionalChinese,

    'zh-hk': TraditionalChinese,

    'zh-mo': TraditionalChinese,

    ja: createTextOverrides('画像として保存...|表として表示...|リセット|表として保存...|その他|（ラベルなし）|データ表|合計|データがありません|問題が発生しました|（値なし）|値|名前|割合|絞り込み...|コピー|コピーしました|コピーに失敗しました|CSV として保存|閉じる|グラフ|表|最大'),

    ru: createTextOverrides('Сохранить как изображение...|Показать в виде таблицы...|Сбросить|Сохранить как таблицу...|Прочее|(Без названия)|Данные в виде таблицы|Итого|Нет данных|Что-то пошло не так|(нет значения)|Значение|Название|Доля|Фильтр...|Копировать|Скопировано|Не удалось скопировать|Сохранить как CSV|Закрыть|диаграмма|таблица|Макс.'),

    ko: createTextOverrides('이미지로 저장...|표로 보기...|초기화|표로 저장...|기타|(레이블 없음)|데이터 표|합계|데이터 없음|문제가 발생했습니다|(값 없음)|값|이름|비율|필터...|복사|복사됨|복사 실패|CSV로 저장|닫기|차트|표|최대'),

    it: createTextOverrides('Salva come immagine...|Mostra come tabella...|Reimposta|Salva come tabella...|Altro|(Senza etichetta)|Dati come tabella|Totale|Nessun dato|Qualcosa è andato storto|(nessun valore)|Valore|Nome|Quota|Filtra...|Copia|Copiato|Copia non riuscita|Salva come CSV|Chiudi|grafico|tabella|Max'),

    nl: createTextOverrides('Opslaan als afbeelding...|Weergeven als tabel...|Resetten|Opslaan als tabel...|Overig|(Geen label)|Gegevens als tabel|Totaal|Geen gegevens|Er is iets misgegaan|(geen waarde)|Waarde|Naam|Aandeel|Filteren...|Kopiëren|Gekopieerd|Kopiëren mislukt|Opslaan als CSV|Sluiten|grafiek|tabel|Max'),

    tr: createTextOverrides('Resim olarak kaydet...|Tablo olarak göster...|Sıfırla|Tablo olarak kaydet...|Diğer|(Etiket yok)|Tablo olarak veriler|Toplam|Veri yok|Bir şeyler ters gitti|(değer yok)|Değer|Ad|Pay|Filtrele...|Kopyala|Kopyalandı|Kopyalanamadı|CSV olarak kaydet|Kapat|grafik|tablo|Maks.'),

    ar: createTextOverrides('حفظ كصورة...|عرض كجدول...|إعادة تعيين|حفظ كجدول...|أخرى|(بدون تسمية)|البيانات كجدول|الإجمالي|لا توجد بيانات|حدث خطأ ما|(لا توجد قيمة)|القيمة|الاسم|الحصة|تصفية...|نسخ|تم النسخ|فشل النسخ|حفظ بصيغة CSV|إغلاق|مخطط|جدول|الحد الأقصى'),

    hi: createTextOverrides('छवि के रूप में सहेजें...|तालिका के रूप में दिखाएँ...|रीसेट करें|तालिका के रूप में सहेजें...|अन्य|(कोई लेबल नहीं)|तालिका के रूप में डेटा|कुल|कोई डेटा नहीं|कुछ गलत हो गया|(कोई मान नहीं)|मान|नाम|हिस्सा|फ़िल्टर करें...|कॉपी करें|कॉपी हो गया|कॉपी विफल रहा|CSV के रूप में सहेजें|बंद करें|चार्ट|तालिका|अधिकतम'),

    pl: createTextOverrides('Zapisz jako obraz...|Pokaż jako tabelę...|Resetuj|Zapisz jako tabelę...|Inne|(Brak etykiety)|Dane w postaci tabeli|Razem|Brak danych|Coś poszło nie tak|(brak wartości)|Wartość|Nazwa|Udział|Filtruj...|Kopiuj|Skopiowano|Nie udało się skopiować|Zapisz jako CSV|Zamknij|wykres|tabela|Maks.'),
}

export default Translations