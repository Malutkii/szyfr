(() => {
  'use strict';

  const ALFABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const OSIE = 'ADFGVX';
  const ZNAKI_POLSKIE = { Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ź: 'Z', Ż: 'Z', ą: 'A', ć: 'C', ę: 'E', ł: 'L', ń: 'N', ó: 'O', ś: 'S', ź: 'Z', ż: 'Z' };
  const pozycje = new Map(Array.from(ALFABET, (znak, indeks) => [znak, indeks]));
  const element = (id) => document.getElementById(id);
  let tryb = 'szyfruj';
  let ostatniWynik = '';
  let krokPokazu = 0;
  let zegarPokazu = null;
  let modelPokazu = null;
  let pytanieQuizu = 0;
  let wynikQuizu = 0;
  let odpowiedzWybrana = false;

  function normalizujPolskieLitery(tekst) {
    let wynik = '';
    for (const znak of tekst.normalize('NFC')) {
      if (ZNAKI_POLSKIE[znak]) wynik += ZNAKI_POLSKIE[znak];
      else if (/^[a-z]$/i.test(znak)) wynik += znak.toUpperCase();
      else wynik += znak;
    }
    return wynik;
  }

  function przygotujTekst(tekst) {
    const normalny = normalizujPolskieLitery(tekst);
    let wynik = '';
    let pominięte = 0;
    let spacjeInterpunkcja = 0;
    let inne = 0;
    for (const znak of normalny) {
      if (pozycje.has(znak)) wynik += znak;
      else {
        pominięte++;
        if (/[\s\p{P}\p{S}]/u.test(znak)) spacjeInterpunkcja++;
        else inne++;
      }
    }
    return { wynik, pominięte, spacjeInterpunkcja, inne };
  }

  function formaLiczbyZnakow(liczba) {
    const koncowka = liczba % 10;
    const dwieOstatnie = liczba % 100;
    if (dwieOstatnie >= 12 && dwieOstatnie <= 14) return 'znaków';
    if (koncowka === 1) return 'znak';
    if (koncowka >= 2 && koncowka <= 4) return 'znaki';
    return 'znaków';
  }

  function przygotujKlucz(tekst) {
    const klucz = normalizujPolskieLitery(tekst);
    if (!klucz) throw new Error('Wpisz klucz transpozycyjny złożony z liter A–Z.');
    if (!/^[A-Z]+$/.test(klucz)) throw new Error('Klucz może zawierać wyłącznie litery A–Z. Usuń spacje, cyfry i znaki interpunkcyjne.');
    return klucz;
  }

  function uporzadkujKolumny(klucz) {
    return Array.from(klucz, (znak, indeks) => ({ znak, indeks }))
      .sort((a, b) => a.znak.localeCompare(b.znak, 'en') || a.indeks - b.indeks)
      .map(elementKolumny => elementKolumny.indeks);
  }

  function zamienNaWspolrzedne(tekst) {
    let wynik = '';
    for (const znak of tekst) {
      const indeks = pozycje.get(znak);
      if (indeks === undefined) throw new Error(`Znak „${znak}” nie należy do obsługiwanego alfabetu.`);
      wynik += OSIE[Math.floor(indeks / 6)] + OSIE[indeks % 6];
    }
    return wynik;
  }

  function zamienNaZnaki(wspolrzedne) {
    if (wspolrzedne.length % 2 !== 0) throw new Error('Ciąg współrzędnych musi mieć parzystą liczbę symboli.');
    let wynik = '';
    for (let indeks = 0; indeks < wspolrzedne.length; indeks += 2) {
      const wiersz = OSIE.indexOf(wspolrzedne[indeks]);
      const kolumna = OSIE.indexOf(wspolrzedne[indeks + 1]);
      if (wiersz < 0 || kolumna < 0) throw new Error(`Nieprawidłowa para współrzędnych: ${wspolrzedne.slice(indeks, indeks + 2)}.`);
      wynik += ALFABET[wiersz * 6 + kolumna];
    }
    return wynik;
  }

  function zaszyfrujTekst(tekst, klucz) {
    const szerokosc = klucz.length;
    const kolejnosc = uporzadkujKolumny(klucz);
    const wspolrzedne = zamienNaWspolrzedne(tekst);
    let szyfrogram = '';
    for (const kolumna of kolejnosc) {
      for (let indeks = kolumna; indeks < wspolrzedne.length; indeks += szerokosc) szyfrogram += wspolrzedne[indeks];
    }
    return { szyfrogram, wspolrzedne, kolejnosc };
  }

  function odszyfrujTekst(szyfrogram, klucz) {
    if (szyfrogram.length % 2 !== 0) throw new Error('Szyfrogram musi mieć parzystą liczbę symboli A, D, F, G, V, X.');
    if (!/^[ADFGVX]+$/.test(szyfrogram)) throw new Error('Szyfrogram może zawierać wyłącznie symbole A, D, F, G, V, X.');
    const szerokosc = klucz.length;
    const liczbaWierszy = Math.ceil(szyfrogram.length / szerokosc);
    const reszta = szyfrogram.length % szerokosc;
    const kolejnosc = uporzadkujKolumny(klucz);
    const kolumny = Array.from({ length: szerokosc }, () => '');
    let poczatek = 0;
    for (const indeksKolumny of kolejnosc) {
      const dlugosc = Math.max(0, liczbaWierszy - (reszta !== 0 && indeksKolumny >= reszta ? 1 : 0));
      kolumny[indeksKolumny] = szyfrogram.slice(poczatek, poczatek + dlugosc);
      poczatek += dlugosc;
    }
    let wspolrzedne = '';
    for (let wiersz = 0; wiersz < liczbaWierszy; wiersz++) {
      for (let kolumna = 0; kolumna < szerokosc; kolumna++) {
        if (kolumny[kolumna][wiersz] !== undefined) wspolrzedne += kolumny[kolumna][wiersz];
      }
    }
    return { tekst: zamienNaZnaki(wspolrzedne), wspolrzedne, kolejnosc, kolumny };
  }

  function ustawWynik(tekst, komunikat, blad) {
    const pole = element('komunikat-szyfratora');
    pole.textContent = komunikat || '';
    pole.classList.toggle('blad', Boolean(blad));
  }

  function aktualizujLicznik() {
    const dlugosc = element('wiadomosc').value.length;
    element('licznik-znakow').textContent = `${dlugosc} ${formaLiczbyZnakow(dlugosc)}`;
  }

  function uruchomOperacje() {
    const pole = element('wiadomosc');
    try {
      const klucz = przygotujKlucz(element('klucz').value);
      const zrodlo = pole.value;
      let wynik;
      let tekstDoPokazu;
      let liczbaWspolrzednych;
      let komunikat = '';
      if (tryb === 'szyfruj') {
        const tekst = przygotujTekst(zrodlo);
        if (!tekst.wynik) throw new Error('Wiadomość nie zawiera żadnych obsługiwanych liter ani cyfr.');
        wynik = zaszyfrujTekst(tekst.wynik, klucz).szyfrogram;
        tekstDoPokazu = tekst.wynik;
        liczbaWspolrzednych = tekst.wynik.length * 2;
        if (tekst.pominięte) {
          komunikat = `Pominięte znaki wejściowe (łącznie: ${tekst.pominięte}). Spacje, interpunkcja i symbole (${tekst.spacjeInterpunkcja}) oraz znaki spoza alfabetu (${tekst.inne}) nie są kodowane. Polskie znaki diakrytyczne sprowadzono do liter podstawowych.`;
        } else if (/[ĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(zrodlo)) {
          komunikat = 'Polskie znaki diakrytyczne sprowadzono do liter podstawowych.';
        } else {
          komunikat = 'Wiadomość zaszyfrowana. Żaden znak wejściowy nie został pominięty.';
        }
      } else {
        const szyfrogram = zrodlo.replace(/[a-z]/g, znak => znak.toUpperCase()).replace(/\s/g, '');
        const pominięteSpacje = zrodlo.length - zrodlo.replace(/\s/g, '').length;
        if (!szyfrogram) throw new Error('Wpisz szyfrogram do odszyfrowania.');
        const rezultat = odszyfrujTekst(szyfrogram, klucz);
        wynik = rezultat.tekst;
        tekstDoPokazu = rezultat.tekst;
        liczbaWspolrzednych = rezultat.wspolrzedne.length;
        komunikat = pominięteSpacje ? `Pominięto ${pominięteSpacje} białych znaków w szyfrogramie. Wynik nie zawiera spacji, ponieważ szyfr ich nie koduje.` : 'Szyfrogram odszyfrowany. Wynik nie zawiera spacji, ponieważ szyfr ich nie koduje.';
      }
      ostatniWynik = wynik;
      element('wynik-szyfratora').textContent = wynik;
      element('status-wyniku').textContent = tryb === 'szyfruj' ? 'SZYFROWANIE ZAKOŃCZONE' : 'ODSZYFROWYWANIE ZAKOŃCZONE';
      element('metryka-wejscie').textContent = `${tekstDoPokazu.length} ${formaLiczbyZnakow(tekstDoPokazu.length).toLocaleUpperCase('pl')}`;
      element('metryka-wspolrzedne').textContent = `${liczbaWspolrzednych} SYMBOLI`;
      element('metryka-klucz').textContent = klucz;
      element('kopiuj-wynik').disabled = false;
      ustawWynik('', komunikat, false);
      przygotujPokaz(tekstDoPokazu, klucz);
      pokazKrok(0);
    } catch (blad) {
      ostatniWynik = '';
      element('wynik-szyfratora').textContent = 'Brak wyniku — popraw dane wejściowe.';
      element('kopiuj-wynik').disabled = true;
      element('metryka-wejscie').textContent = '—';
      element('metryka-wspolrzedne').textContent = '—';
      element('metryka-klucz').textContent = '—';
      ustawWynik('', blad instanceof Error ? blad.message : 'Nie udało się wykonać operacji.', true);
      element('status-wyniku').textContent = 'SPRAWDŹ DANE WEJŚCIOWE';
    }
  }

  function uniewaznijWynik() {
    ostatniWynik = '';
    element('wynik-szyfratora').textContent = 'Tutaj pojawi się wynik';
    element('status-wyniku').textContent = 'OCZEKUJE NA DANE';
    element('metryka-wejscie').textContent = '—';
    element('metryka-wspolrzedne').textContent = '—';
    element('metryka-klucz').textContent = '—';
    element('kopiuj-wynik').disabled = true;
    ustawWynik('', '', false);
  }

  function ustawTryb(nowyTryb) {
    tryb = nowyTryb;
    document.querySelectorAll('.tryb-przycisk').forEach(przycisk => {
      const aktywny = przycisk.dataset.tryb === tryb;
      przycisk.classList.toggle('aktywny', aktywny);
      przycisk.setAttribute('aria-pressed', String(aktywny));
    });
    element('wykonaj-operacje').querySelector('span').textContent = tryb === 'szyfruj' ? 'Szyfruj wiadomość' : 'Odszyfruj wiadomość';
    element('wiadomosc').placeholder = tryb === 'szyfruj' ? 'Wpisz wiadomość do zaszyfrowania…' : 'Wpisz szyfrogram złożony z A, D, F, G, V, X…';
    uniewaznijWynik();
  }

  function skopiujWynik() {
    if (!ostatniWynik) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      ustawWynik('', 'Schowek jest niedostępny w tym kontekście. Zaznacz i skopiuj wynik ręcznie.', true);
      return;
    }
    navigator.clipboard.writeText(ostatniWynik).then(() => {
      ustawWynik('', 'Wynik skopiowano do schowka.', false);
    }).catch(() => {
      ustawWynik('', 'Nie udało się skopiować wyniku. Zaznacz i skopiuj go ręcznie.', true);
    });
  }

  function wyczyscFormularz() {
    element('wiadomosc').value = '';
    element('wynik-szyfratora').textContent = 'Tutaj pojawi się wynik';
    element('status-wyniku').textContent = 'OCZEKUJE NA DANE';
    element('metryka-wejscie').textContent = '—';
    element('metryka-wspolrzedne').textContent = '—';
    element('metryka-klucz').textContent = '—';
    element('kopiuj-wynik').disabled = true;
    ostatniWynik = '';
    aktualizujLicznik();
    ustawWynik('', '', false);
    przygotujPokaz('ATAKOSWICIE', 'TAJNY');
    pokazKrok(0);
  }

  function przygotujKwadrat() {
    const siatka = element('kwadrat-interaktywny');
    const gora = document.querySelector('.kwadrat-podpis--gora');
    const bok = document.querySelector('.kwadrat-podpis--bok');
    siatka.replaceChildren();
    gora.replaceChildren();
    bok.replaceChildren();
    for (const znak of OSIE) {
      const naglowekKolumny = document.createElement('span');
      naglowekKolumny.textContent = znak;
      gora.append(naglowekKolumny);
      const naglowekWiersza = document.createElement('span');
      naglowekWiersza.textContent = znak;
      bok.append(naglowekWiersza);
    }
    Array.from(ALFABET).forEach((znak, indeks) => {
      const wiersz = Math.floor(indeks / 6);
      const kolumna = indeks % 6;
      const przycisk = document.createElement('button');
      przycisk.type = 'button';
      przycisk.className = 'kwadrat-komorka';
      przycisk.textContent = znak;
      przycisk.setAttribute('role', 'gridcell');
      przycisk.setAttribute('aria-label', `${znak}, wiersz ${OSIE[wiersz]}, kolumna ${OSIE[kolumna]}`);
      przycisk.dataset.wiersz = String(wiersz);
      przycisk.dataset.kolumna = String(kolumna);
      przycisk.addEventListener('click', () => pokazWspolrzedne(znak));
      siatka.append(przycisk);
    });
  }

  function pokazWspolrzedne(znak) {
    const wartosc = normalizujPolskieLitery(znak.trim());
    const indeks = pozycje.get(wartosc);
    document.querySelectorAll('.kwadrat-komorka').forEach(przycisk => {
      const zaznaczonyWiersz = indeks !== undefined && Number(przycisk.dataset.wiersz) === Math.floor(indeks / 6);
      const zaznaczonaKolumna = indeks !== undefined && Number(przycisk.dataset.kolumna) === indeks % 6;
      const zaznaczonePole = indeks !== undefined && ALFABET[indeks] === przycisk.textContent;
      przycisk.classList.toggle('podswietlony-wiersz', zaznaczonyWiersz);
      przycisk.classList.toggle('podswietlona-kolumna', zaznaczonaKolumna);
      przycisk.classList.toggle('wybrany', zaznaczonePole);
    });
    if (indeks === undefined) {
      element('wynik-wspolrzednych').innerHTML = '— <span>→ — —</span>';
      element('komunikat-kwadratu').textContent = wartosc ? 'Wpisz jedną literę A–Z lub cyfrę 0–9.' : 'Wybierz znak lub pole kwadratu.';
      element('wiersz-wynik').textContent = '—';
      element('kolumna-wynik').textContent = '—';
      return;
    }
    const wiersz = Math.floor(indeks / 6);
    const kolumna = indeks % 6;
    element('wynik-wspolrzednych').innerHTML = `${ALFABET[indeks]} <span>→ ${OSIE[wiersz]}${OSIE[kolumna]}</span>`;
    element('komunikat-kwadratu').textContent = `Wiersz ${OSIE[wiersz]}, kolumna ${OSIE[kolumna]}.`;
    element('wiersz-wynik').textContent = OSIE[wiersz];
    element('kolumna-wynik').textContent = OSIE[kolumna];
    if (element('szukaj-znaku').value !== wartosc) element('szukaj-znaku').value = wartosc;
  }

  function przygotujMiniKwadrat() {
    const mini = document.querySelector('.mini-kwadrat');
    for (const znak of ALFABET) {
      const pole = document.createElement('span');
      pole.textContent = znak;
      mini.append(pole);
    }
  }

  const krokiPokazu = [
    { etykieta: 'TEKST JAWNY', tytul: 'Wiadomość zaczyna podróż.', opis: 'Wybieramy krótki tekst bez spacji. W szyfratorze polskie znaki są jawnie zamieniane na podstawowe, a znaki spoza alfabetu pomijane z ostrzeżeniem.', plansza: 'KOMUNIKAT', stopka: 'WIADOMOŚĆ ŹRÓDŁOWA' },
    { etykieta: 'PODSTAWIENIE', tytul: 'Znaki otrzymują współrzędne.', opis: 'Każdy znak z kwadratu 6 × 6 zamieniamy na parę: symbol wiersza, a następnie symbol kolumny.', plansza: 'PARY WSPÓŁRZĘDNYCH', stopka: 'WIERSZ · KOLUMNA' },
    { etykieta: 'CIĄG WSPÓŁRZĘDNYCH', tytul: 'Pary łączą się w jeden ciąg.', opis: 'Łączymy wszystkie pary w kolejności tekstu jawnego. Na tym etapie niczego jeszcze nie przestawiamy.', plansza: 'CIĄG PRZED TRANSPOZYCJĄ', stopka: 'KOLEJNOŚĆ ZACHOWANA' },
    { etykieta: 'TRANSPOZYCJA KOLUMNOWA', tytul: 'Klucz ustala kolejność kolumn.', opis: 'Zapisujemy ciąg w wierszach pod literami klucza. Odczytujemy całe kolumny w kolejności alfabetycznej; przy powtórzeniu litery pierwsza kolumna jest odczytywana jako pierwsza.', plansza: 'TABLICA TRANSPOZYCYJNA', stopka: 'WIERSZE WYPEŁNIANE OD LEWEJ' },
    { etykieta: 'SZYFROGRAM', tytul: 'Wiadomość zmieniła postać.', opis: 'Odczytane kolumny tworzą szyfrogram. Deszyfrowanie wykonuje dokładnie te same etapy w odwrotnej kolejności.', plansza: 'WYNIK KOŃCOWY', stopka: 'SZYFROGRAM · ADFGVX' }
  ];

  function przygotujPokaz(tekst, klucz) {
    let jawny = tekst;
    if (!jawny) jawny = 'ATAKOSWICIE';
    const kluczNormalny = przygotujKlucz(klucz);
    const wspolrzedne = zamienNaWspolrzedne(jawny);
    const zaszyfrowany = zaszyfrujTekst(jawny, kluczNormalny);
    modelPokazu = { jawny, wspolrzedne, klucz: kluczNormalny, szyfrogram: zaszyfrowany.szyfrogram, kolejnosc: zaszyfrowany.kolejnosc };
  }

  function utworzTabelePokazu() {
    const { wspolrzedne, klucz, kolejnosc } = modelPokazu;
    const liczbaWierszy = Math.ceil(wspolrzedne.length / klucz.length);
    const tabela = document.createElement('div');
    tabela.className = 'mini-tabela';
    tabela.style.setProperty('--kolumny', String(klucz.length));
    for (let kolumna = 0; kolumna < klucz.length; kolumna++) {
      const komorka = document.createElement('span');
      komorka.className = 'naglowek';
      komorka.textContent = klucz[kolumna];
      if (kolejnosc.indexOf(kolumna) === 0) komorka.classList.add('akcent');
      tabela.append(komorka);
    }
    for (let kolumna = 0; kolumna < klucz.length; kolumna++) {
      const pozycja = document.createElement('span');
      pozycja.className = 'naglowek';
      pozycja.textContent = String(kolejnosc.indexOf(kolumna) + 1);
      pozycja.setAttribute('aria-label', `Kolumna odczytywana jako ${kolejnosc.indexOf(kolumna) + 1}`);
      if (kolejnosc.indexOf(kolumna) === 0) pozycja.classList.add('akcent');
      tabela.append(pozycja);
    }
    for (let wiersz = 0; wiersz < liczbaWierszy; wiersz++) {
      for (let kolumna = 0; kolumna < klucz.length; kolumna++) {
        const komorka = document.createElement('span');
        const znak = wspolrzedne[wiersz * klucz.length + kolumna];
        komorka.textContent = znak || '·';
        if (znak && kolejnosc.indexOf(kolumna) === 0) komorka.classList.add('akcent');
        tabela.append(komorka);
      }
    }
    return tabela;
  }

  function pokazKrok(numer) {
    krokPokazu = Math.max(0, Math.min(krokiPokazu.length - 1, numer));
    const krok = krokiPokazu[krokPokazu];
    element('numer-kroku').textContent = String(krokPokazu + 1).padStart(2, '0');
    element('etykieta-kroku').textContent = krok.etykieta;
    element('tytul-kroku').textContent = krok.tytul;
    element('opis-kroku').textContent = krok.opis;
    element('etykieta-planszy').textContent = krok.plansza;
    element('stopka-planszy').textContent = krok.stopka;
    const plansza = element('zawartosc-planszy');
    plansza.replaceChildren();
    if (krokPokazu === 0) plansza.textContent = modelPokazu.jawny;
    if (krokPokazu === 1) {
      const pary = document.createElement('div');
      pary.className = 'pary-wspolrzednych';
      for (let indeks = 0; indeks < modelPokazu.jawny.length; indeks++) {
        const para = document.createElement('span');
        para.className = 'para-wspolrzednych';
        para.textContent = modelPokazu.wspolrzedne.slice(indeks * 2, indeks * 2 + 2);
        const znak = document.createElement('small');
        znak.textContent = modelPokazu.jawny[indeks];
        para.append(znak);
        pary.append(para);
      }
      plansza.append(pary);
    }
    if (krokPokazu === 2) plansza.textContent = modelPokazu.wspolrzedne;
    if (krokPokazu === 3) plansza.append(utworzTabelePokazu());
    if (krokPokazu === 4) plansza.textContent = modelPokazu.szyfrogram;
    const kropki = element('kropki-krokow');
    kropki.replaceChildren();
    krokiPokazu.forEach((_, indeks) => {
      const punkt = document.createElement('button');
      punkt.type = 'button';
      punkt.className = indeks === krokPokazu ? 'aktywny' : '';
      punkt.setAttribute('aria-label', `Przejdź do kroku ${indeks + 1}`);
      punkt.addEventListener('click', () => { zatrzymajPokaz(); pokazKrok(indeks); });
      kropki.append(punkt);
    });
    element('krok-wstecz').disabled = krokPokazu === 0;
    element('krok-dalej').disabled = krokPokazu === krokiPokazu.length - 1;
  }

  function zatrzymajPokaz() {
    if (zegarPokazu) window.clearInterval(zegarPokazu);
    zegarPokazu = null;
  }

  const pytania = [
    { tresc: 'Kiedy wprowadzono niemiecki system ADFGX, poprzednika ADFGVX?', odpowiedzi: ['W 1914 roku, na początku wojny.', 'W marcu 1918 roku.', 'W 1925 roku.', 'Dopiero po zakończeniu wojny.'], poprawna: 1, wyjasnienie: 'ADFGX pojawił się w marcu 1918 roku. Rozszerzony wariant ADFGVX nastąpił później, wiosną tego samego roku.' },
    { tresc: 'Ile pól ma kwadrat Polibiusza używany w ADFGVX?', odpowiedzi: ['25 pól, czyli 5 × 5.', '30 pól, czyli 5 × 6.', '36 pól, czyli 6 × 6.', '49 pól, czyli 7 × 7.'], poprawna: 2, wyjasnienie: 'Kwadrat ma 6 wierszy i 6 kolumn, co daje 36 pól: 26 liter oraz 10 cyfr.' },
    { tresc: 'Który zestaw tworzy alfabet szyfru ADFGVX?', odpowiedzi: ['A, B, C, D, E, F.', 'A, D, F, G, V, X.', 'A, D, F, G, X.', 'A, E, I, O, U, Y.'], poprawna: 1, wyjasnienie: 'Sześć symboli A, D, F, G, V, X służy do oznaczania wierszy i kolumn kwadratu.' },
    { tresc: 'Co dzieje się w etapie podstawienia?', odpowiedzi: ['Znaki są usuwane z tekstu.', 'Każdy znak zamienia się w parę współrzędnych.', 'Litery klucza zastępują samogłoski.', 'Tekst jest odwracany od końca.'], poprawna: 1, wyjasnienie: 'Położenie znaku w kwadracie 6 × 6 wyznacza parę: symbol wiersza i symbol kolumny.' },
    { tresc: 'Na czym polega transpozycja kolumnowa?', odpowiedzi: ['Na zmianie każdego znaku na losowy symbol.', 'Na odczytaniu kolumn w kolejności wyznaczonej kluczem.', 'Na przestawieniu liter alfabetu wejściowego.', 'Na zamianie cyfr na spacje.'], poprawna: 1, wyjasnienie: 'Transpozycja nie zmienia symboli, lecz ich kolejność — kolumny są odczytywane według klucza.' },
    { tresc: 'Jaką rolę pełni klucz transpozycyjny?', odpowiedzi: ['Określa kolejność odczytu kolumn.', 'Wskazuje, które litery usunąć.', 'Zastępuje kwadrat Polibiusza.', 'Określa język tekstu jawnego.'], poprawna: 0, wyjasnienie: 'Litery klucza ustalają alfabetyczną kolejność kolumn. Przy powtarzających się literach zachowujemy ich kolejność z klucza.' },
    { tresc: 'Co robimy podczas odszyfrowywania?', odpowiedzi: ['Odczytujemy kolumny, odtwarzamy ciąg par i kwadrat.', 'Sortujemy szyfrogram od A do Z.', 'Usuwamy wszystkie powtarzające się symbole.', 'Zamieniamy każdą literę na cyfrę.'], poprawna: 0, wyjasnienie: 'Najpierw odwracamy transpozycję, a potem dzielimy ciąg symboli na pary i odczytujemy znaki z kwadratu.' },
    { tresc: 'Czy ADFGVX zapewnia współczesne bezpieczeństwo informacji?', odpowiedzi: ['Tak, jeśli klucz jest dłuższy niż 10 liter.', 'Tak, ponieważ używa sześciu symboli.', 'Nie — ma znaczenie historyczne, ale jest podatny na analizę.', 'Tak, o ile wiadomość zawiera cyfry.'], poprawna: 2, wyjasnienie: 'ADFGVX jest klasycznym szyfrem historycznym. Zachowuje wzorce statystyczne i nie powinien chronić współczesnych poufnych danych.' }
  ];

  function pokazPytanie() {
    const zawartosc = element('quiz-zawartosc');
    zawartosc.replaceChildren();
    const pytanie = pytania[pytanieQuizu];
    element('quiz-status').textContent = `PYTANIE ${String(pytanieQuizu + 1).padStart(2, '0')} / ${String(pytania.length).padStart(2, '0')}`;
    element('quiz-punkty').textContent = `WYNIK: ${wynikQuizu}`;
    element('quiz-postep').style.width = `${(pytanieQuizu / pytania.length) * 100}%`;
    const tytul = document.createElement('h3');
    tytul.className = 'quiz-pytanie';
    tytul.textContent = pytanie.tresc;
    zawartosc.append(tytul);
    const odpowiedzi = document.createElement('div');
    odpowiedzi.className = 'quiz-odpowiedzi';
    pytanie.odpowiedzi.forEach((tekst, indeks) => {
      const przycisk = document.createElement('button');
      przycisk.type = 'button';
      przycisk.className = 'quiz-odpowiedz';
      const litera = document.createElement('span');
      litera.className = 'quiz-odpowiedz__litera';
      litera.textContent = String.fromCharCode(65 + indeks);
      const tresc = document.createElement('span');
      tresc.textContent = tekst;
      przycisk.append(litera, tresc);
      przycisk.addEventListener('click', () => wybierzOdpowiedz(indeks));
      odpowiedzi.append(przycisk);
    });
    zawartosc.append(odpowiedzi);
    const informacja = document.createElement('p');
    informacja.className = 'quiz-informacja';
    informacja.id = 'quiz-informacja';
    informacja.setAttribute('aria-live', 'polite');
    zawartosc.append(informacja);
  }

  function wybierzOdpowiedz(indeks) {
    if (odpowiedzWybrana) return;
    odpowiedzWybrana = true;
    const pytanie = pytania[pytanieQuizu];
    const przyciski = Array.from(document.querySelectorAll('.quiz-odpowiedz'));
    przyciski.forEach((przycisk, numer) => {
      przycisk.disabled = true;
      if (numer === pytanie.poprawna) przycisk.classList.add('dobra');
      else if (numer === indeks) przycisk.classList.add('zla');
    });
    const poprawna = indeks === pytanie.poprawna;
    if (poprawna) wynikQuizu++;
    element('quiz-punkty').textContent = `WYNIK: ${wynikQuizu}`;
    element('quiz-informacja').textContent = `${poprawna ? 'Dobrze!' : 'Tym razem nie.'} ${pytanie.wyjasnienie}`;
    const dalej = document.createElement('button');
    dalej.type = 'button';
    dalej.className = 'przycisk przycisk--zloty quiz-dalej';
    dalej.textContent = pytanieQuizu === pytania.length - 1 ? 'Zobacz wynik' : 'Następne pytanie';
    dalej.addEventListener('click', przejdzDalej);
    element('quiz-zawartosc').append(dalej);
  }

  function przejdzDalej() {
    if (pytanieQuizu === pytania.length - 1) {
      pokazWynikQuizu();
      return;
    }
    pytanieQuizu++;
    odpowiedzWybrana = false;
    pokazPytanie();
  }

  function pokazWynikQuizu() {
    element('quiz-status').textContent = 'PODSUMOWANIE';
    element('quiz-punkty').textContent = `WYNIK: ${wynikQuizu} / ${pytania.length}`;
    element('quiz-postep').style.width = '100%';
    const zawartosc = element('quiz-zawartosc');
    zawartosc.innerHTML = '';
    const koniec = document.createElement('div');
    koniec.className = 'quiz-koniec';
    const wynik = document.createElement('div');
    wynik.className = 'quiz-koniec__wynik';
    wynik.textContent = `${wynikQuizu}/${pytania.length}`;
    const tytul = document.createElement('h3');
    tytul.textContent = wynikQuizu === pytania.length ? 'Doskonale rozszyfrowane.' : wynikQuizu >= 5 ? 'Dobra znajomość szyfru.' : 'Warto wrócić do laboratorium.';
    const opis = document.createElement('p');
    opis.textContent = 'Możesz powtórzyć test i sprawdzić swoją wiedzę jeszcze raz.';
    const powtorz = document.createElement('button');
    powtorz.type = 'button';
    powtorz.className = 'przycisk przycisk--zloty';
    powtorz.textContent = 'Powtórz test';
    powtorz.addEventListener('click', () => {
      pytanieQuizu = 0;
      wynikQuizu = 0;
      odpowiedzWybrana = false;
      pokazPytanie();
    });
    koniec.append(wynik, tytul, opis, powtorz);
    zawartosc.append(koniec);
  }

  function rysujWykres(rodzaj) {
    const wykres = element('wykres-czestotliwosci');
    wykres.replaceChildren();
    const symbole = Array.from(OSIE);
    let wartosci = [5, 2, 4, 1, 3, 2];
    let tytul = 'ROZKŁAD ZNAKÓW SZYFRU';
    let opis = 'Wybierz analizę powyżej. Wykres pokazuje, jak często występuje każdy z sześciu symboli w próbce szyfrogramu.';
    let probka = 'PRÓBKA: ADFGVX';
    if (rodzaj === 'klucz') {
      wartosci = [2, 4, 1, 5, 3, 2];
      tytul = 'WPŁYW DŁUGOŚCI KLUCZA';
      probka = 'SCHEMAT: 6 KOLUMN';
      opis = 'Inna długość klucza daje inną liczbę kolumn i inny układ odczytu. Sama liczba kolumn nie usuwa statystyki tekstu.';
    } else if (rodzaj === 'wzorce') {
      wartosci = [5, 1, 4, 1, 3, 1];
      tytul = 'POWTARZALNOŚĆ SYMBOLI';
      probka = 'SCHEMAT: WZORCE';
      opis = 'Widoczne powtórzenia to wskazówki strukturalne. To ilustracja pojęcia, nie odszyfrowanie rzeczywistego komunikatu.';
    } else if (rodzaj === 'historycznie') {
      wartosci = [2, 5, 3, 4, 1, 3];
      tytul = 'ANALIZA KRYPTLOGICZNA';
      probka = 'KONTEKST: 1918';
      opis = 'Georges Painvin analizował przechwycone szyfrogramy ADFGVX w 1918 roku. Wykres jest wyłącznie poglądowy, a nie rekonstrukcją danych historycznych.';
    }
    element('tytul-analizy').textContent = tytul;
    element('licznik-analizy').textContent = probka;
    element('opis-analizy').textContent = opis;
    const maks = Math.max(...wartosci);
    symbole.forEach((symbol, indeks) => {
      const kolumna = document.createElement('div');
      kolumna.className = 'wykres__kolumna';
      const slupek = document.createElement('span');
      slupek.className = 'wykres__slup';
      slupek.style.height = `${Math.max(4, (wartosci[indeks] / maks) * 100)}%`;
      slupek.setAttribute('aria-label', `${symbol}: ${wartosci[indeks]}`);
      const litera = document.createElement('span');
      litera.className = 'wykres__litera';
      litera.textContent = symbol;
      kolumna.append(slupek, litera);
      wykres.append(kolumna);
    });
  }

  function ustawMotyw() {
    const przycisk = element('przelacz-motyw');
    const dzien = document.documentElement.dataset.motyw === 'dzien';
    przycisk.setAttribute('aria-label', dzien ? 'Przełącz na tryb nocny' : 'Przełącz na tryb dzienny');
    document.querySelector('meta[name="theme-color"]').content = dzien ? '#f3ebdd' : '#090a08';
  }

  function przygotujMotyw() {
    ustawMotyw();
    element('przelacz-motyw').addEventListener('click', () => {
      const motyw = document.documentElement.dataset.motyw === 'noc' ? 'dzien' : 'noc';
      document.documentElement.dataset.motyw = motyw;
      ustawMotyw();
      try {
        localStorage.setItem('adfgvx-motyw', motyw);
      } catch {
        element('przelacz-motyw').title = 'Motyw zmieniono, ale przeglądarka nie pozwala zapisać preferencji.';
      }
    });
  }

  function przygotujTlo() {
    const kontener = element('znaki-tla');
    const symbole = 'ADFGVX0123456789';
    for (let indeks = 0; indeks < 23; indeks++) {
      const znak = document.createElement('span');
      znak.className = 'znak-tla';
      znak.textContent = symbole[Math.floor(Math.random() * symbole.length)];
      znak.style.left = `${Math.random() * 100}%`;
      znak.style.top = `${Math.random() * 100}%`;
      znak.style.fontSize = `${10 + Math.random() * 15}px`;
      znak.style.animationDelay = `${Math.random() * 8}s`;
      znak.style.animationDuration = `${7 + Math.random() * 8}s`;
      kontener.append(znak);
    }
  }

  function przygotujMenu() {
    const menu = element('menu-glowne');
    const przycisk = element('przelacz-menu');
    przycisk.addEventListener('click', () => {
      const otwarte = menu.classList.toggle('otwarte');
      przycisk.setAttribute('aria-expanded', String(otwarte));
      przycisk.setAttribute('aria-label', otwarte ? 'Zamknij menu' : 'Otwórz menu');
      przycisk.innerHTML = `<i data-lucide="${otwarte ? 'x' : 'menu'}"></i>`;
      odswiezIkony();
    });
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      menu.classList.remove('otwarte');
      przycisk.setAttribute('aria-expanded', 'false');
      przycisk.setAttribute('aria-label', 'Otwórz menu');
    }));
  }

  function przygotujAnimacjeWejscia() {
    const cele = document.querySelectorAll('.naglowek-sekcji, .etap, .kwadrat-wprowadzenie, .tablica-panel, .szyfrator, .demonstracja, .analiza-uklad, .quiz-uklad, .ciekawostka, .podsumowanie');
    cele.forEach(celeElement => celeElement.classList.add('pojawia-sie'));
    if (!('IntersectionObserver' in window)) {
      cele.forEach(celeElement => celeElement.classList.add('widoczny'));
      return;
    }
    const obserwator = new IntersectionObserver(wpisy => {
      wpisy.forEach(wpis => {
        if (wpis.isIntersecting) {
          wpis.target.classList.add('widoczny');
          obserwator.unobserve(wpis.target);
        }
      });
    }, { threshold: .12 });
    cele.forEach(celeElement => obserwator.observe(celeElement));
  }

  function przygotujPrzewijanie() {
    const pasek = element('postep-strony');
    const aktualizuj = () => {
      const zakres = document.documentElement.scrollHeight - window.innerHeight;
      pasek.style.width = `${zakres > 0 ? Math.min(100, (window.scrollY / zakres) * 100) : 0}%`;
    };
    window.addEventListener('scroll', aktualizuj, { passive: true });
    window.addEventListener('resize', aktualizuj);
    aktualizuj();
  }

  function odswiezIkony() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  }

  function uruchom() {
    przygotujTlo();
    przygotujMotyw();
    przygotujMenu();
    przygotujKwadrat();
    przygotujMiniKwadrat();
    przygotujPokaz('ATAKOSWICIE', 'TAJNY');
    pokazKrok(0);
    pokazPytanie();
    rysujWykres('czestotliwosc');
    przygotujAnimacjeWejscia();
    przygotujPrzewijanie();
    odswiezIkony();
    if (window.katex && typeof window.katex.render === 'function') {
      document.querySelectorAll('[data-math]').forEach(wzor => {
        window.katex.render(wzor.dataset.math, wzor, { throwOnError: false, displayMode: true, output: 'html' });
      });
    }

    element('wiadomosc').addEventListener('input', aktualizujLicznik);
    element('wiadomosc').addEventListener('input', uniewaznijWynik);
    element('klucz').addEventListener('input', uniewaznijWynik);
    element('wykonaj-operacje').addEventListener('click', uruchomOperacje);
    element('kopiuj-wynik').addEventListener('click', skopiujWynik);
    element('wyczysc-formularz').addEventListener('click', wyczyscFormularz);
    element('wczytaj-przyklad').addEventListener('click', () => {
      ustawTryb('szyfruj');
      element('wiadomosc').value = 'Atak o świcie, godzina 0600!';
      element('klucz').value = 'TAJNY';
      aktualizujLicznik();
      uniewaznijWynik();
      ustawWynik('', 'Przykład zawiera polskie znaki, spacje i interpunkcję, aby zademonstrować ich normalizację.', false);
    });
    document.querySelectorAll('.tryb-przycisk').forEach(przycisk => przycisk.addEventListener('click', () => ustawTryb(przycisk.dataset.tryb)));
    element('szukaj-znaku').addEventListener('input', zdarzenie => {
      const wartosc = zdarzenie.target.value;
      if (!wartosc.trim()) { pokazWspolrzedne(''); return; }
      const znak = normalizujPolskieLitery(wartosc.trim())[0] || '';
      pokazWspolrzedne(znak);
    });
    element('wyczysc-wyszukiwanie').addEventListener('click', () => {
      element('szukaj-znaku').value = '';
      pokazWspolrzedne('');
      element('szukaj-znaku').focus();
    });
    document.querySelectorAll('.punkt-czasu').forEach(przycisk => przycisk.addEventListener('click', () => {
    document.querySelectorAll('.punkt-czasu').forEach(punkt => {
      const aktywny = punkt === przycisk;
      punkt.classList.toggle('aktywny', aktywny);
      punkt.setAttribute('aria-pressed', String(aktywny));
    });
      const opisy = {
        'czas-marzec': 'ADFGX — pięć symboli, kwadrat 5 × 5 i 25 pól. Wariant nie obejmował cyfr.',
        'czas-czerwiec': 'Wiosną 1918 roku rozszerzono ADFGX do ADFGVX. Szósty symbol pozwolił użyć tablicy 6 × 6 z cyframi.',
        'czas-analiza': 'W czerwcu 1918 roku francuski kryptolog Georges Painvin analizował przechwycone wiadomości ADFGVX. To przykład historycznej kryptoanalizy, nie dowód na niełamliwość szyfru.'
      };
      element('opis-czasu').textContent = opisy[przycisk.dataset.rozdzial];
    }));
    document.querySelectorAll('.analiza-punkt').forEach(przycisk => przycisk.addEventListener('click', () => {
      document.querySelectorAll('.analiza-punkt').forEach(punkt => punkt.classList.toggle('aktywny', punkt === przycisk));
      rysujWykres(przycisk.dataset.analiza);
    }));
    element('krok-wstecz').addEventListener('click', () => { zatrzymajPokaz(); pokazKrok(krokPokazu - 1); });
    element('krok-dalej').addEventListener('click', () => { zatrzymajPokaz(); pokazKrok(krokPokazu + 1); });
    element('odtworz-kroki').addEventListener('click', () => {
      zatrzymajPokaz();
      if (krokPokazu === krokiPokazu.length - 1) pokazKrok(0);
      zegarPokazu = window.setInterval(() => {
        if (krokPokazu >= krokiPokazu.length - 1) { zatrzymajPokaz(); return; }
        pokazKrok(krokPokazu + 1);
      }, 1700);
    });
    element('zatrzymaj-kroki').addEventListener('click', zatrzymajPokaz);
    element('resetuj-kroki').addEventListener('click', () => { zatrzymajPokaz(); pokazKrok(0); });
    document.querySelectorAll('.punkt-czasu').forEach(przycisk => przycisk.setAttribute('aria-pressed', String(przycisk.classList.contains('aktywny'))));
    odswiezIkony();
  }

  document.addEventListener('DOMContentLoaded', uruchom, { once: true });
})();
