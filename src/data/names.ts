import type { BabyName, CustomNameRecord, NameGender, NameOrigin } from '../types';
import { EXTRA_SWEDISH_NAMES, type RawNameTuple } from './extraSwedishNames';
import { EXTRA_NORSE_AND_INTL_NAMES } from './extraNorseAndIntlNames';
import { EXTRA_NAMES_WAVE_2A } from './extraNamesWave2A';
import { EXTRA_NAMES_WAVE_2B } from './extraNamesWave2B';

export function toNameSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/å/g, 'aa')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/é/g, 'e')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const RAW_NAMES: RawNameTuple[] = [
  // =========================================================
  // SVENSKA FLICKNAMN
  // =========================================================
  ['Astrid', 'flicka', 'svenskt', 'Gudomligt skön och älskad', 'Klassiskt', '27 november'],
  ['Maja', 'flicka', 'svenskt', 'Svensk kortform av Maria, vårkänsla', 'Tidlöst', '28 februari', ['Maya']],
  ['Alma', 'flicka', 'svenskt', 'Mild, vänlig och livgivande själ', 'Klassiskt', '8 september'],
  ['Elsa', 'flicka', 'svenskt', 'Ädel och löftesrik, svensk form av Elisabet', 'Klassiskt', '30 oktober'],
  ['Vera', 'flicka', 'svenskt', 'Sanning och trohet', 'Tidlöst', '30 maj'],
  ['Selma', 'flicka', 'svenskt', 'Gudomligt skydd och litterär värme', 'Klassiskt', '27 juni'],
  ['Signe', 'flicka', 'svenskt', 'Ny seger och välsignelse', 'Klassiskt', '23 augusti'],
  ['Ebba', 'flicka', 'svenskt', 'Styrka och mod, kortform av Eberhard', 'Klassiskt', '6 mars'],
  ['Agnes', 'flicka', 'svenskt', 'Ren, mild och ljus', 'Klassiskt', '21 januari'],
  ['Alva', 'flicka', 'svenskt', 'Älva och nordiskt naturväsen', 'Naturnära', '3 september'],
  ['Ella', 'flicka', 'svenskt', 'Ljus, strålande och lekfull', 'Tidlöst', '19 februari'],
  ['Klara', 'flicka', 'svenskt', 'Klar, lysande och ren', 'Klassiskt', '12 augusti', ['Clara']],
  ['Linnea', 'flicka', 'svenskt', 'Svensk skogsblomma uppkallad efter Linné', 'Naturnära', '13 maj'],
  ['Lovisa', 'flicka', 'svenskt', 'Berömd kämpe, kunglig svensk klassiker', 'Klassiskt', '25 augusti'],
  ['Siri', 'flicka', 'svenskt', 'Segerrik och vacker, kortform av Sigrid', 'Kort & enkelt', '15 september'],
  ['Stina', 'flicka', 'svenskt', 'Svensk kortform av Kristina', 'Folkligt', '24 juli'],
  ['Märta', 'flicka', 'svenskt', 'Husets härskarinna, varm svensk klassiker', 'Klassiskt', '27 juli'],
  ['Ingrid', 'flicka', 'svenskt', 'Vacker och älskad av guden Ing', 'Klassiskt', '9 oktober'],
  ['Hedvig', 'flicka', 'svenskt', 'Strid och styrka med tidlös charm', 'Klassiskt', '15 oktober'],
  ['Rut', 'flicka', 'svenskt', 'Vänskap och skönhet', 'Kort & enkelt', '4 januari'],
  ['Majken', 'flicka', 'svenskt', 'Lilla Maja, varmt och karaktärsfullt', 'Vintage', '19 maj'],
  ['Ines', 'flicka', 'svenskt', 'Mjuk, mild och klar', 'Modernt', '21 januari'],
  ['Iris', 'flicka', 'svenskt', 'Regnbåge och vårblomma', 'Naturnära', '10 december'],
  ['Ester', 'flicka', 'svenskt', 'Stjärna som lyser i mörkret', 'Klassiskt', '31 mars'],
  ['Tove', 'flicka', 'svenskt', 'Duva och nordisk styrka', 'Kort & enkelt', '2 november'],
  ['Moa', 'flicka', 'svenskt', 'Svenskt smeknamn för moder, mjukt och jordnära', 'Kort & enkelt', '18 november'],
  ['Wilma', 'flicka', 'svenskt', 'Viljestark beskyddare', 'Modernt', '26 maj', ['Vilma']],
  ['Lova', 'flicka', 'svenskt', 'Lovord och löfte', 'Modernt', '2 oktober'],
  ['Tyra', 'flicka', 'svenskt', 'Tors kämpe, kraftfullt och mjukt', 'Klassiskt', '12 september'],
  ['Svea', 'flicka', 'svenskt', 'Moder Svea — djupt svenskt arv', 'Klassiskt', '2 januari'],
  ['Hildur', 'flicka', 'svenskt', 'Modig kämpe, gammalsvensk pärla', 'Vintage', '18 januari'],
  ['Ellen', 'flicka', 'svenskt', 'Fackla och strålande ljus', 'Tidlöst', '18 augusti'],
  ['Hanna', 'flicka', 'svenskt', 'Nåd, värme och vänlighet', 'Tidlöst', '5 januari', ['Hannah']],
  ['Karin', 'flicka', 'svenskt', 'Svensk form av Katarina, ren och klar', 'Klassiskt', '2 augusti'],
  ['Sofia', 'flicka', 'svenskt', 'Visdom och eftertanke', 'Klassiskt', '15 maj', ['Sophie']],
  ['Emilia', 'flicka', 'svenskt', 'Flitig, vänlig och nyfiken', 'Tidlöst', '14 november'],
  ['Filippa', 'flicka', 'svenskt', 'Hästvän med kunglig svensk klang', 'Klassiskt', '2 maj'],
  ['Hedda', 'flicka', 'svenskt', 'Livfull kortform av Hedvig', 'Modernt', '15 oktober'],
  ['Kerstin', 'flicka', 'svenskt', 'Traditionellt svenskt namn med värme', 'Vintage', '24 juli'],
  ['Hilma', 'flicka', 'svenskt', 'Beskyddande och konstnärlig', 'Vintage', '16 maj'],
  ['Juni', 'flicka', 'svenskt', 'Sommarmånad fylld av ljus', 'Naturnära'],
  ['Meja', 'flicka', 'svenskt', 'Styrka och förmåga, modernt svenskt namn', 'Modernt'],
  ['Linn', 'flicka', 'svenskt', 'Kortform av Linnea, också vattenfall', 'Kort & enkelt', '13 maj'],
  ['Tilda', 'flicka', 'svenskt', 'Styrka i strid, kortform av Matilda', 'Tidlöst', '14 mars'],
  ['Matilda', 'flicka', 'svenskt', 'Mäktig och modig', 'Klassiskt', '14 mars'],
  ['Joline', 'flicka', 'svenskt', 'Vacker och sprudlande', 'Modernt'],
  ['Elin', 'flicka', 'svenskt', 'Strålande ljus, svensk form av Helena', 'Tidlöst', '31 juli'],
  ['Malin', 'flicka', 'svenskt', 'Svensk form av Magdalena, tidlöst enkelt', 'Tidlöst', '10 december'],
  ['Frida', 'flicka', 'svenskt', 'Frid, skönhet och kärlek', 'Klassiskt', '22 februari'],
  ['Greta', 'flicka', 'svenskt', 'Pärla, svensk klassiker med karaktär', 'Vintage', '20 juli'],
  ['Elvira', 'flicka', 'svenskt', 'Sann, vit och ädel', 'Klassiskt', '1 mars'],
  ['Viola', 'flicka', 'svenskt', 'Violblomma med mild sötma', 'Naturnära', '29 oktober'],
  ['Livia', 'flicka', 'svenskt', 'Liv, olivträd och mild styrka', 'Modernt'],
  ['Nelly', 'flicka', 'svenskt', 'Ljus och värme, kortform av Kornelia', 'Modernt', '20 februari', ['Nellie']],
  ['Kornelia', 'flicka', 'svenskt', 'Stark som körsbärsträdets ved', 'Klassiskt', '3 december'],
  ['Lovis', 'flicka', 'svenskt', 'Lekfull kortform av Lovisa', 'Kort & enkelt'],
  ['Smilla', 'flicka', 'svenskt', 'Leende och glädje', 'Modernt'],
  ['Vendela', 'flicka', 'svenskt', 'Vandrare med mjuk klang', 'Klassiskt', '8 november'],
  ['Agata', 'flicka', 'svenskt', 'God och varmhjärtad', 'Vintage', '5 februari'],
  ['Bodil', 'flicka', 'svenskt', 'Hjälp och styrka', 'Vintage', '26 januari'],
  ['Dagny', 'flicka', 'svenskt', 'Ny dag och gryningsljus', 'Vintage', '11 september'],
  ['Minnie', 'flicka', 'svenskt', 'Kärlek och vilja, lätt och glatt', 'Modernt'],
  ['Kajsa', 'flicka', 'svenskt', 'Glad och sprudlande svensk form av Karin', 'Folkligt', '2 augusti'],
  ['Noomi', 'flicka', 'svenskt', 'Skönhet och mildhet i svensk form', 'Modernt'],

  // =========================================================
  // NORDISKA & FORNNORDISKA FLICKNAMN
  // =========================================================
  ['Freja', 'flicka', 'nordiskt', 'Nordisk kärleks- och fruktbarhetsgudinna', 'Fornnordiskt', '23 januari'],
  ['Saga', 'flicka', 'nordiskt', 'Berättelse, historia och sierska', 'Fornnordiskt', '8 mars'],
  ['Liv', 'flicka', 'nordiskt', 'Liv och skydd i fornnordisk tradition', 'Kort & enkelt', '12 april'],
  ['Sigrid', 'flicka', 'nordiskt', 'Vacker seger i nordisk mytologi', 'Fornnordiskt', '15 september'],
  ['Ylva', 'flicka', 'nordiskt', 'Varginna — vild, modig och beskyddande', 'Fornnordiskt', '11 april'],
  ['Idun', 'flicka', 'nordiskt', 'Ungdomens och vårens gudinna', 'Fornnordiskt', '29 november'],
  ['Ronja', 'flicka', 'nordiskt', 'Frisinnad skogsdotter skapad av Astrid Lindgren', 'Nordiskt', '14 september'],
  ['Tuva', 'flicka', 'nordiskt', 'Skön och mjuk som en grästuva', 'Naturnära'],
  ['Embla', 'flicka', 'nordiskt', 'Den första kvinnan i nordisk mytologi, almträd', 'Fornnordiskt'],
  ['Ragna', 'flicka', 'nordiskt', 'Gudarnas råd och visdom', 'Fornnordiskt', '1 oktober'],
  ['Solveig', 'flicka', 'nordiskt', 'Solens väg och husets styrka', 'Nordiskt', '4 juni'],
  ['Sunniva', 'flicka', 'nordiskt', 'Solgåva med norskt och fornnordiskt ursprung', 'Nordiskt'],
  ['Eira', 'flicka', 'nordiskt', 'Läkande kraft och skonsamhet', 'Fornnordiskt'],
  ['Tindra', 'flicka', 'nordiskt', 'Att glittra och tindra som stjärnor', 'Naturnära'],
  ['Vilda', 'flicka', 'nordiskt', 'Fri, vild och full av livslust', 'Naturnära'],
  ['Nanna', 'flicka', 'nordiskt', 'Modig och mild, Balders hustru i mytologin', 'Fornnordiskt', '3 april'],
  ['Disa', 'flicka', 'nordiskt', 'Ödesgudinna och rådig kvinna', 'Fornnordiskt', '3 februari'],
  ['Edda', 'flicka', 'nordiskt', 'Fornnordisk skaldekonst och poesi', 'Fornnordiskt'],
  ['Lykke', 'flicka', 'nordiskt', 'Lycka och glädje på danska och norska', 'Nordiskt'],
  ['Asta', 'flicka', 'nordiskt', 'Kärlek och gudomlig skönhet', 'Kort & enkelt', '27 november'],
  ['Siv', 'flicka', 'nordiskt', 'Brud och samhörighet, Tors hustru', 'Fornnordiskt', '8 mars'],
  ['Synne', 'flicka', 'nordiskt', 'Norsk form av Sunniva — solens gåva', 'Nordiskt'],
  ['Tora', 'flicka', 'nordiskt', 'Tors styrka och beskydd', 'Fornnordiskt', '5 mars'],
  ['Frigg', 'flicka', 'nordiskt', 'Älskad, hemmets och visdomens gudinna', 'Fornnordiskt'],
  ['Inga', 'flicka', 'nordiskt', 'Beskyddad av guden Ing', 'Kort & enkelt', '25 oktober'],
  ['Gry', 'flicka', 'nordiskt', 'Gryning och morgonljus', 'Naturnära'],
  ['My', 'flicka', 'nordiskt', 'Liten, kvick och envis nordisk klassiker', 'Kort & enkelt'],
  ['Runa', 'flicka', 'nordiskt', 'Hemlig visdom och runskrift', 'Fornnordiskt'],
  ['Alfhild', 'flicka', 'nordiskt', 'Älvornas kämpe', 'Fornnordiskt', '3 september'],
  ['Tilde', 'flicka', 'nordiskt', 'Mjuk nordisk variant av Matilda', 'Modernt'],
  ['Line', 'flicka', 'nordiskt', 'Ren, mild och rakryggad', 'Kort & enkelt'],
  ['Sanne', 'flicka', 'nordiskt', 'Lilja och sanning', 'Nordiskt'],
  ['Mille', 'flicka', 'nordiskt', 'Mild och flitig, populärt i hela Norden', 'Modernt'],
  ['Vår', 'flicka', 'nordiskt', 'Vårens ankomst och nytt liv', 'Naturnära'],
  ['Sol', 'flicka', 'nordiskt', 'Strålande sol och värme', 'Naturnära'],
  ['Helle', 'flicka', 'nordiskt', 'Helig och hel, dansk-norsk klassiker', 'Nordiskt'],
  ['Maren', 'flicka', 'nordiskt', 'Havets stjärna i nordisk tappning', 'Nordiskt'],

  // =========================================================
  // ENGELSKA / INTERNATIONELLA FLICKNAMN VANLIGA I SVERIGE
  // =========================================================
  ['Alice', 'flicka', 'engelskt', 'Ädel och varm — ett av Sveriges mest älskade namn', 'Internationellt', '23 juni'],
  ['Olivia', 'flicka', 'engelskt', 'Olivträd och fredssymbol', 'Internationellt', '15 april'],
  ['Lily', 'flicka', 'engelskt', 'Lilja — renhet och sommarblomning', 'Internationellt', undefined, ['Lilly']],
  ['Chloe', 'flicka', 'engelskt', 'Ungt grönt skott och spirande vår', 'Internationellt'],
  ['Stella', 'flicka', 'engelskt', 'Stjärna med klar, internationell klang', 'Internationellt', '15 augusti'],
  ['Nora', 'flicka', 'engelskt', 'Ljus och heder, lika hemma i Sverige som utomlands', 'Tidlöst', '11 juli'],
  ['Mila', 'flicka', 'engelskt', 'Kär, mild och älskad', 'Modernt'],
  ['Ellie', 'flicka', 'engelskt', 'Strålande ljus, varmt och lättsamt', 'Modernt'],
  ['Molly', 'flicka', 'engelskt', 'Havets stjärna, glatt och folkkärt i Sverige', 'Tidlöst'],
  ['Bonnie', 'flicka', 'engelskt', 'Vacker, glad och hjärtlig på skotska/engelska', 'Modernt'],
  ['Nova', 'flicka', 'engelskt', 'Ny stjärna som flammar upp på himlen', 'Modernt'],
  ['Zoe', 'flicka', 'engelskt', 'Liv och energi', 'Kort & enkelt'],
  ['Leah', 'flicka', 'engelskt', 'Mjuk och harmonisk klassiker', 'Tidlöst', undefined, ['Lea']],
  ['Hailey', 'flicka', 'engelskt', 'Hängiven och ljus äng', 'Modernt'],
  ['Naomi', 'flicka', 'engelskt', 'Behaglig, mild och skön', 'Internationellt'],
  ['Celine', 'flicka', 'engelskt', 'Himmelsk och elegant', 'Internationellt'],
  ['Evelyn', 'flicka', 'engelskt', 'Önskad och livfull', 'Klassiskt'],
  ['Grace', 'flicka', 'engelskt', 'Behag, värme och enkel elegans', 'Internationellt'],
  ['Ruby', 'flicka', 'engelskt', 'Rubinröd ädelsten', 'Vintage'],
  ['Ivy', 'flicka', 'engelskt', 'Murgröna — trohet och grönska', 'Naturnära'],
  ['Hazel', 'flicka', 'engelskt', 'Hasselträd och varma hösttoner', 'Naturnära'],
  ['Emma', 'flicka', 'engelskt', 'Hel, stark och universell klassiker', 'Tidlöst', '23 juli'],
  ['Julia', 'flicka', 'engelskt', 'Ungdomlig och varmhjärtad', 'Tidlöst', '16 februari'],
  ['Isabelle', 'flicka', 'engelskt', 'Löfte och skönhet', 'Klassiskt', '30 oktober', ['Isabel']],
  ['Felicia', 'flicka', 'engelskt', 'Lycka och framgång', 'Tidlöst', '14 januari'],
  ['Alicia', 'flicka', 'engelskt', 'Ädel och ljus variant av Alice', 'Modernt'],
  ['Bianca', 'flicka', 'engelskt', 'Vit, klar och strålande', 'Internationellt'],
  ['Scarlett', 'flicka', 'engelskt', 'Scharlakansröd och full av mod', 'Modernt'],
  ['Daisy', 'flicka', 'engelskt', 'Tusensköna — dagens öga', 'Naturnära'],
  ['Lucy', 'flicka', 'engelskt', 'Ljus och gryning', 'Klassiskt'],
  ['Annie', 'flicka', 'engelskt', 'Vänlig och varmhjärtad', 'Tidlöst'],
  ['Cleo', 'flicka', 'engelskt', 'Ära och nyfikenhet', 'Kort & enkelt'],
  ['Sienna', 'flicka', 'engelskt', 'Varm jordton och solsken', 'Modernt'],
  ['Aria', 'flicka', 'engelskt', 'Melodi, luft och lätthet', 'Modernt'],
  ['Elise', 'flicka', 'engelskt', 'Glädje och löfte', 'Klassiskt', '20 september'],
  ['Lydia', 'flicka', 'engelskt', 'Vacker och klassisk klang', 'Klassiskt'],
  ['Elsie', 'flicka', 'engelskt', 'Varm, charmig variant av Elsa', 'Vintage'],
  ['Willow', 'flicka', 'engelskt', 'Pilträd — smidig och naturnära', 'Naturnära'],
  ['Millie', 'flicka', 'engelskt', 'Mild styrka och glädje', 'Modernt'],

  // =========================================================
  // SVENSKA POJKNAMN
  // =========================================================
  ['Hugo', 'pojke', 'svenskt', 'Tanke, sinne och klokhet', 'Tidlöst', '3 november'],
  ['August', 'pojke', 'svenskt', 'Vördnadsvärd och varm sensommar', 'Klassiskt', '7 januari'],
  ['Nils', 'pojke', 'svenskt', 'Folkets seger — djupt älskad svensk klassiker', 'Klassiskt', '8 oktober'],
  ['Otto', 'pojke', 'svenskt', 'Rikedom och lycka', 'Klassiskt', '9 april'],
  ['Arvid', 'pojke', 'svenskt', 'Örn och skog, rotfast svenskt namn', 'Klassiskt', '31 augusti'],
  ['Albin', 'pojke', 'svenskt', 'Vit, ljus och klar', 'Tidlöst', '1 mars'],
  ['Axel', 'pojke', 'svenskt', 'Fredens fader, stark svensk klassiker', 'Klassiskt', '16 juni'],
  ['Emil', 'pojke', 'svenskt', 'Vänlig, ivrig och full av upptåg', 'Klassiskt', '14 november'],
  ['Erik', 'pojke', 'svenskt', 'Evig härskare, nordisk kungaklassiker', 'Klassiskt', '18 maj', ['Eric']],
  ['Filip', 'pojke', 'svenskt', 'Hästvän och varmhjärtad', 'Tidlöst', '2 maj', ['Philip']],
  ['Gustav', 'pojke', 'svenskt', 'Götarnas stav och stöd', 'Klassiskt', '6 juni'],
  ['Malte', 'pojke', 'svenskt', 'Härskare och beskyddare', 'Tidlöst', '28 november'],
  ['Melker', 'pojke', 'svenskt', 'Ljusets konung, folkkärt i Sverige', 'Klassiskt', '6 januari'],
  ['Olle', 'pojke', 'svenskt', 'Förfäders ättling, varmt och jordnära', 'Klassiskt', '29 juli'],
  ['Oskar', 'pojke', 'svenskt', 'Guds spjut och hjortvän', 'Klassiskt', '1 december', ['Oscar']],
  ['Tage', 'pojke', 'svenskt', 'Mottagare och löfte, charmig svensk vintage', 'Vintage', '3 augusti'],
  ['Ville', 'pojke', 'svenskt', 'Viljestark beskyddare', 'Kort & enkelt'],
  ['Valter', 'pojke', 'svenskt', 'Mäktig ledare med klassisk skärpa', 'Klassiskt', '29 januari', ['Walter']],
  ['Folke', 'pojke', 'svenskt', 'Folkets ledare, gammalsvenskt och varmt', 'Vintage', '14 februari'],
  ['Frans', 'pojke', 'svenskt', 'Fri man, stilfullt och kort', 'Klassiskt', '4 oktober'],
  ['Ivar', 'pojke', 'svenskt', 'Idegran och bågskytt', 'Klassiskt', '31 januari'],
  ['Sixten', 'pojke', 'svenskt', 'Segersten — stadigt och lekfullt', 'Klassiskt', '14 december'],
  ['Sture', 'pojke', 'svenskt', 'Stolt, stark och självständig', 'Vintage', '13 september'],
  ['Ebbe', 'pojke', 'svenskt', 'Modig som ett vildsvin, mjukt och kort', 'Kort & enkelt', '6 mars'],
  ['Edvin', 'pojke', 'svenskt', 'Rik och trofast vän', 'Klassiskt', '11 mars', ['Edwin']],
  ['Hjalmar', 'pojke', 'svenskt', 'Hjälmprydd kämpe', 'Vintage', '16 januari'],
  ['Torsten', 'pojke', 'svenskt', 'Tors sten — jordnära och kraftfullt', 'Vintage', '23 februari'],
  ['Svante', 'pojke', 'svenskt', 'Svenskt historiskt namn med värme', 'Vintage', '10 juni'],
  ['Algot', 'pojke', 'svenskt', 'Ädel och vänlig', 'Vintage', '30 juli'],
  ['Holger', 'pojke', 'svenskt', 'Ö-spjut, skandinavisk värme', 'Vintage', '30 mars'],
  ['Knut', 'pojke', 'svenskt', 'Knuten — sammanhållning och styrka', 'Kort & enkelt', '13 januari'],
  ['Ossian', 'pojke', 'svenskt', 'Liten hjort, poetiskt och klangfullt', 'Klassiskt', '1 december'],
  ['Ludvig', 'pojke', 'svenskt', 'Berömd kämpe', 'Klassiskt', '2 oktober', ['Ludwig']],
  ['Viktor', 'pojke', 'svenskt', 'Segrare med trygg klang', 'Tidlöst', '22 januari', ['Victor']],
  ['Anton', 'pojke', 'svenskt', 'Ovärderlig och varm', 'Tidlöst', '17 januari'],
  ['Isak', 'pojke', 'svenskt', 'Han som skrattar och sprider glädje', 'Tidlöst', '19 december'],
  ['Gösta', 'pojke', 'svenskt', 'Svensk kortform av Gustav', 'Vintage', '6 juni'],
  ['Uno', 'pojke', 'svenskt', 'Den ende och unika', 'Kort & enkelt'],
  ['Ture', 'pojke', 'svenskt', 'Tors beskydd, lätt och piggt', 'Klassiskt', '28 april'],
  ['Vilgot', 'pojke', 'svenskt', 'God vilja och gott hjärta', 'Klassiskt'],
  ['Hannes', 'pojke', 'svenskt', 'Nåd och vänlighet, kortform av Johannes', 'Tidlöst', '29 augusti'],
  ['Alfred', 'pojke', 'svenskt', 'Alvernas rådgivare, varmt och klokt', 'Klassiskt', '3 januari'],
  ['Aron', 'pojke', 'svenskt', 'Upplyst och högrest', 'Tidlöst', '1 juli'],
  ['Kalle', 'pojke', 'svenskt', 'Fri man, glatt och folkligt', 'Folkligt', '28 januari'],
  ['Karl', 'pojke', 'svenskt', 'Fri och stark', 'Klassiskt', '28 januari', ['Carl']],
  ['Johan', 'pojke', 'svenskt', 'Tidlös svensk favorit', 'Klassiskt', '27 december'],
  ['Alvar', 'pojke', 'svenskt', 'Älvornas krigare och öländsk natur', 'Naturnära', '18 september'],
  ['Melvin', 'pojke', 'svenskt', 'Mild vän och rådgivare', 'Modernt'],
  ['Einar', 'pojke', 'svenskt', 'Ensam kämpe med stilla styrka', 'Vintage', '26 september'],
  ['Henning', 'pojke', 'svenskt', 'Hemmets ledare', 'Vintage', '22 maj'],
  ['Bror', 'pojke', 'svenskt', 'Broder och gemenskap', 'Kort & enkelt', '5 oktober'],
  ['Ernst', 'pojke', 'svenskt', 'Allvar, målmedvetenhet och värme', 'Vintage', '2 mars'],
  ['Evert', 'pojke', 'svenskt', 'Stark och trofast med viskulturell själ', 'Vintage', '24 oktober'],
  ['Tore', 'pojke', 'svenskt', 'Tors kämpe', 'Klassiskt', '19 oktober'],
  ['Klas', 'pojke', 'svenskt', 'Folkets seger, kort och rakryggat', 'Kort & enkelt', '7 juli'],
  ['Rasmus', 'pojke', 'svenskt', 'Älskad och efterlängtad', 'Tidlöst', '26 oktober'],
  ['Linus', 'pojke', 'svenskt', 'Linblomma, mjukt och vänligt', 'Tidlöst', '26 november'],

  // =========================================================
  // NORDISKA & FORNNORDISKA POJKNAMN
  // =========================================================
  ['Viggo', 'pojke', 'nordiskt', 'Strid och livskraft, älskat i hela Norden', 'Nordiskt'],
  ['Loke', 'pojke', 'nordiskt', 'Klyftig, lekfull och påhittig i nordisk mytologi', 'Fornnordiskt'],
  ['Birk', 'pojke', 'nordiskt', 'Björkträd — naturnära och modigt', 'Naturnära'],
  ['Tor', 'pojke', 'nordiskt', 'Åskans och beskyddets gud', 'Fornnordiskt', '19 oktober'],
  ['Vidar', 'pojke', 'nordiskt', 'Skogskrigare och skogens beskyddare', 'Fornnordiskt', '31 augusti'],
  ['Balder', 'pojke', 'nordiskt', 'Ljusets, fredens och godhetens gud', 'Fornnordiskt'],
  ['Björn', 'pojke', 'nordiskt', 'Stark och trygg som skogens björn', 'Naturnära', '18 juni'],
  ['Sigge', 'pojke', 'nordiskt', 'Seger — glatt, kort och nordiskt', 'Kort & enkelt'],
  ['Leif', 'pojke', 'nordiskt', 'Arvinge och upptäcktsresande', 'Fornnordiskt', '30 juni'],
  ['Ragnar', 'pojke', 'nordiskt', 'Gudarnas råd och kraft', 'Fornnordiskt', '1 oktober'],
  ['Sören', 'pojke', 'nordiskt', 'Allvarlig och pålitlig nordisk klassiker', 'Nordiskt', '23 oktober'],
  ['Espen', 'pojke', 'nordiskt', 'Norsk-dansk form av Esbjörn — guds björn', 'Nordiskt'],
  ['Mikkel', 'pojke', 'nordiskt', 'Nordisk form av Mikael, piggt och varmt', 'Nordiskt'],
  ['Kasper', 'pojke', 'nordiskt', 'Skattmästare med nordisk klang', 'Nordiskt', '6 januari', ['Casper']],
  ['Jesper', 'pojke', 'nordiskt', 'Dansk-svensk variant av Kasper', 'Nordiskt', '26 juli'],
  ['Asger', 'pojke', 'nordiskt', 'Asarnas spjut', 'Fornnordiskt'],
  ['Halvar', 'pojke', 'nordiskt', 'Klippa och väktare', 'Fornnordiskt', '14 maj'],
  ['Runar', 'pojke', 'nordiskt', 'Hemlig visdom och runor', 'Fornnordiskt'],
  ['Tyr', 'pojke', 'nordiskt', 'Rättvisans och modets fornnordiska gud', 'Fornnordiskt'],
  ['Frode', 'pojke', 'nordiskt', 'Klok, vis och fredsälskande', 'Fornnordiskt'],
  ['Storm', 'pojke', 'nordiskt', 'Naturkraft och energi', 'Naturnära'],
  ['Ask', 'pojke', 'nordiskt', 'Askträd — den förste mannen i nordisk mytologi', 'Fornnordiskt'],
  ['Skage', 'pojke', 'nordiskt', 'Udde mot havet, kargt och vackert', 'Naturnära'],
  ['Eskil', 'pojke', 'nordiskt', 'Gudomlig hjälm och sköld', 'Fornnordiskt', '12 juni'],
  ['Helge', 'pojke', 'nordiskt', 'Hel, frisk och lyckosam', 'Fornnordiskt', '30 september'],
  ['Harald', 'pojke', 'nordiskt', 'Härförare och kungligt nordiskt arv', 'Fornnordiskt', '1 april'],
  ['Olof', 'pojke', 'nordiskt', 'Förfädernas ättling', 'Fornnordiskt', '29 juli'],
  ['Sander', 'pojke', 'nordiskt', 'Människornas försvarare i nordisk tappning', 'Nordiskt'],
  ['Mads', 'pojke', 'nordiskt', 'Dansk kortform av Mattias — gåva', 'Kort & enkelt'],
  ['Vilde', 'pojke', 'nordiskt', 'Fri och levande, älskat i Norge och Sverige', 'Naturnära'],
  ['Stig', 'pojke', 'nordiskt', 'Vandrare på skogens stig', 'Naturnära', '17 december'],
  ['Torkel', 'pojke', 'nordiskt', 'Tors hjälm', 'Fornnordiskt', '26 februari'],
  ['Tryggve', 'pojke', 'nordiskt', 'Trygg, trofast och pålitlig', 'Fornnordiskt', '23 september'],
  ['Gunnar', 'pojke', 'nordiskt', 'Modig kämpe', 'Fornnordiskt', '9 januari'],
  ['Håkan', 'pojke', 'nordiskt', 'Högättad son', 'Fornnordiskt', '14 juni'],
  ['Måns', 'pojke', 'nordiskt', 'Den store — svensk form av Magnus', 'Kort & enkelt', '19 augusti'],
  ['Kaj', 'pojke', 'nordiskt', 'Glädje och enkelhet', 'Kort & enkelt', '16 oktober'],
  ['Ulf', 'pojke', 'nordiskt', 'Varg — starkt och tidlöst fornnordiskt', 'Fornnordiskt', '11 april'],
  ['Valdemar', 'pojke', 'nordiskt', 'Berömd härskare i Norden', 'Klassiskt', '18 april'],
  ['Birkir', 'pojke', 'nordiskt', 'Björkträd på isländska, stark och ljus', 'Naturnära'],

  // =========================================================
  // ENGELSKA / INTERNATIONELLA POJKNAMN VANLIGA I SVERIGE
  // =========================================================
  ['Liam', 'pojke', 'engelskt', 'Viljestark beskyddare — mångårig topplistefavorit i Sverige', 'Internationellt'],
  ['Noah', 'pojke', 'engelskt', 'Ro, vila och tröst', 'Internationellt', '31 mars'],
  ['Oliver', 'pojke', 'engelskt', 'Olivträd och fred, varmt och tidlöst', 'Internationellt', '15 april'],
  ['William', 'pojke', 'engelskt', 'Beslutsam beskyddare', 'Klassiskt', '6 april'],
  ['Lucas', 'pojke', 'engelskt', 'Ljusbringare, internationellt men helt hemma i Sverige', 'Tidlöst', '18 oktober', ['Lukas']],
  ['Leo', 'pojke', 'engelskt', 'Lejon — modigt, kort och kraftfullt', 'Kort & enkelt', '28 juni'],
  ['Theo', 'pojke', 'engelskt', 'Gåva, varmt och modernt', 'Kort & enkelt'],
  ['Milo', 'pojke', 'engelskt', 'Mild, älskad och vänlig', 'Modernt'],
  ['Jack', 'pojke', 'engelskt', 'Rakt, lekfullt och tidlöst engelskt namn', 'Kort & enkelt'],
  ['Henry', 'pojke', 'engelskt', 'Hemmets herre, klassiskt och varmt', 'Klassiskt', '19 januari'],
  ['Elliot', 'pojke', 'engelskt', 'Ljus och hoppfull, mycket populärt i Sverige', 'Modernt', undefined, ['Elliott']],
  ['Vincent', 'pojke', 'engelskt', 'Segrare med elegant klang', 'Klassiskt', '22 januari'],
  ['Matteo', 'pojke', 'engelskt', 'Gåva med mjuk internationell melodi', 'Modernt'],
  ['Adrian', 'pojke', 'engelskt', 'Från havet vid Adria', 'Tidlöst', '4 mars'],
  ['Benjamin', 'pojke', 'engelskt', 'Lyckans son', 'Tidlöst', '28 december'],
  ['Alexander', 'pojke', 'engelskt', 'Människornas försvarare', 'Klassiskt', '12 december'],
  ['Max', 'pojke', 'engelskt', 'Den störste — kort och full av energi', 'Kort & enkelt', '1 februari'],
  ['Colin', 'pojke', 'engelskt', 'Ung segrare med mjuk engelsk klang', 'Modernt'],
  ['Harry', 'pojke', 'engelskt', 'Hemmets beskyddare, charmig svensk-engelsk favorit', 'Klassiskt', '10 oktober'],
  ['Elton', 'pojke', 'engelskt', 'Gammal stad och musikalisk själ', 'Modernt'],
  ['Noel', 'pojke', 'engelskt', 'Jul och vinterljus', 'Modernt'],
  ['Levi', 'pojke', 'engelskt', 'Samhörighet och gemenskap', 'Kort & enkelt'],
  ['Loui', 'pojke', 'engelskt', 'Varm och musikalisk klang', 'Modernt', undefined, ['Louie']],
  ['Julian', 'pojke', 'engelskt', 'Ungdomlig och mjuk', 'Klassiskt'],
  ['Sebastian', 'pojke', 'engelskt', 'Vördad och respekterad', 'Tidlöst', '20 januari'],
  ['Felix', 'pojke', 'engelskt', 'Lycklig och lyckobringande', 'Tidlöst', '14 januari'],
  ['Leon', 'pojke', 'engelskt', 'Lejon med klar internationell klang', 'Modernt'],
  ['Gabriel', 'pojke', 'engelskt', 'Styrka och budbärare', 'Klassiskt', '24 mars'],
  ['Adam', 'pojke', 'engelskt', 'Jord och människa, enkelt över hela världen', 'Tidlöst', '23 december'],
  ['Simon', 'pojke', 'engelskt', 'Den som lyssnar', 'Tidlöst', '28 oktober'],
  ['David', 'pojke', 'engelskt', 'Älskad och varm', 'Klassiskt', '25 juni'],
  ['Daniel', 'pojke', 'engelskt', 'Rättvis och trygg', 'Tidlöst', '11 december'],
  ['Jonathan', 'pojke', 'engelskt', 'Gåva och vänskap', 'Tidlöst', '22 december', ['Jonatan']],
  ['Arthur', 'pojke', 'engelskt', 'Björn och ädel styrka', 'Klassiskt', '13 april', ['Artur']],
  ['Owen', 'pojke', 'engelskt', 'Välboren och modig ung kämpe', 'Internationellt'],
  ['James', 'pojke', 'engelskt', 'Tidlös engelsk klassiker', 'Internationellt'],
  ['George', 'pojke', 'engelskt', 'Jordbrukare, varm engelsk vintage', 'Vintage'],
  ['Theodore', 'pojke', 'engelskt', 'Gåva med klassisk tyngd', 'Klassiskt', undefined, ['Theodor']],
  ['Miles', 'pojke', 'engelskt', 'Vänlig och orädd', 'Internationellt'],
  ['Jude', 'pojke', 'engelskt', 'Lovordad och varm', 'Kort & enkelt'],
  ['Dylan', 'pojke', 'engelskt', 'Havets son på kymriska', 'Internationellt'],
  ['Frank', 'pojke', 'engelskt', 'Ärlig, öppen och fri', 'Vintage', '4 oktober'],
  ['Kevin', 'pojke', 'engelskt', 'Vänlig och godhjärtad', 'Internationellt', '7 september'],
  ['Samuel', 'pojke', 'engelskt', 'Hörd och efterlängtad', 'Tidlöst', '1 september'],
  ['Ted', 'pojke', 'engelskt', 'Rik beskyddare, varmt och enkelt', 'Kort & enkelt'],
  ['Bastian', 'pojke', 'engelskt', 'Kortform av Sebastian med pigg energi', 'Modernt'],
  ['Kian', 'pojke', 'engelskt', 'Urgammal och kunglig, populärt i Sverige', 'Modernt'],

  // =========================================================
  // KÖNSNEUTRALA / UNISEX NAMN I SVERIGE
  // =========================================================
  ['Lo', 'unisex', 'svenskt', 'Lodjur — naturnära, kort och älskat i Sverige', 'Naturnära'],
  ['Charlie', 'unisex', 'engelskt', 'Fri och sprudlande, populärt för alla i Sverige', 'Modernt'],
  ['Billie', 'unisex', 'engelskt', 'Beslutsam beskyddare med modern värme', 'Modernt'],
  ['Love', 'unisex', 'svenskt', 'Svensk form av Lovis och engelska ordet för kärlek', 'Tidlöst', '2 oktober', ['Lowe']],
  ['Vide', 'unisex', 'svenskt', 'Videbuske och vårtecken', 'Naturnära'],
  ['Juno', 'unisex', 'engelskt', 'Ungdomlig himmelsgudinna med modern skärpa', 'Modernt'],
  ['Mika', 'unisex', 'nordiskt', 'Vänlig och lättburen internationell favorit', 'Kort & enkelt'],
  ['Kim', 'unisex', 'nordiskt', 'Modig och klassiskt könsneutralt i Sverige', 'Kort & enkelt', '20 mars'],
  ['Robin', 'unisex', 'engelskt', 'Rödhake och strålande glans', 'Tidlöst', '7 juni'],
  ['Alex', 'unisex', 'engelskt', 'Beskyddare och hjälpare', 'Kort & enkelt'],
  ['Sam', 'unisex', 'engelskt', 'Solig och jordnära', 'Kort & enkelt'],
  ['Eli', 'unisex', 'engelskt', 'Upphöjd och ljus', 'Kort & enkelt'],
  ['Mio', 'unisex', 'svenskt', 'Min egen — älskat genom Astrid Lindgren', 'Modernt'],
  ['Noor', 'unisex', 'engelskt', 'Ljus och klarhet', 'Kort & enkelt'],
  ['Rio', 'unisex', 'engelskt', 'Flod och fri rörelse', 'Naturnära'],
  ['Sasha', 'unisex', 'engelskt', 'Människornas försvarare', 'Internationellt'],
  ['Bo', 'unisex', 'svenskt', 'Boende, hem och trygghet', 'Kort & enkelt', '5 juni'],
  ['Lee', 'unisex', 'engelskt', 'Äng och glänta', 'Kort & enkelt'],
  ['Tintin', 'unisex', 'svenskt', 'Lekfullt och nyfiket äventyrsnamn', 'Modernt'],
  ['Iben', 'unisex', 'nordiskt', 'Idegran — danskt och norskt naturnamn', 'Naturnära'],
  ['Juniper', 'unisex', 'engelskt', 'Enbärsbuske — frisk nordisk skogsdoft', 'Naturnära'],
  ['Vinter', 'unisex', 'svenskt', 'Klar vinterdag och snöglitter', 'Naturnära'],
  ['Björk', 'unisex', 'nordiskt', 'Nordiskt björkträd, ljust och friskt', 'Naturnära'],
];

// Deduplicate strictly by normalized slug ID, primary display name, and existing spelling variants
const seenIds = new Set<string>();
const seenNames = new Set<string>();

const ALL_RAW_NAMES: RawNameTuple[] = [
  ...RAW_NAMES,
  ...EXTRA_SWEDISH_NAMES,
  ...EXTRA_NORSE_AND_INTL_NAMES,
  ...EXTRA_NAMES_WAVE_2A,
  ...EXTRA_NAMES_WAVE_2B,
];

export const BABY_NAMES: BabyName[] = ALL_RAW_NAMES.reduce<BabyName[]>((acc, item) => {
  const [name, gender, origin, meaning, vibe, namnsdag, variants] = item;
  const id = toNameSlug(name);
  const normalizedName = name.trim().toLowerCase();
  if (seenIds.has(id) || seenNames.has(normalizedName)) {
    return acc;
  }
  seenIds.add(id);
  seenNames.add(normalizedName);
  const cleanVariants = (variants ?? []).filter((v) => !seenNames.has(v.trim().toLowerCase()));
  for (const v of cleanVariants) {
    seenNames.add(v.trim().toLowerCase());
  }
  acc.push({
    id,
    name,
    gender,
    origin,
    meaning,
    vibe,
    ...(namnsdag ? { namnsdag } : {}),
    ...(cleanVariants.length > 0 ? { variants: cleanVariants } : {}),
  });
  return acc;
}, []);

export const VIBE_OPTIONS = [
  'Klassiskt',
  'Tidlöst',
  'Modernt',
  'Vintage',
  'Fornnordiskt',
  'Nordiskt',
  'Kort & enkelt',
  'Naturnära',
  'Internationellt',
  'Folkligt',
] as const;

export function customRecordToBabyName(record: CustomNameRecord): BabyName {
  const validOrigin =
    record.origin === 'svenskt' || record.origin === 'nordiskt' || record.origin === 'engelskt'
      ? record.origin
      : /[åäöÅÄÖ]/.test(record.name)
        ? 'svenskt'
        : 'engelskt';

  return {
    id: record.id,
    name: record.name,
    gender: record.gender,
    origin: validOrigin,
    meaning: record.meaning.trim() || 'Klangfullt och personligt namnval',
    vibe: record.vibe?.trim() || 'Tidlöst',
    ...(record.namnsdag?.trim() ? { namnsdag: record.namnsdag.trim() } : {}),
    ...(record.recent2y ? { recent2y: record.recent2y } : {}),
    ...(record.recent10y ? { recent10y: record.recent10y } : {}),
    ...(record.last70y ? { last70y: record.last70y } : {}),
    addedBy: record.addedBy,
  };
}

export function buildCustomNameId(name: string): string {
  return `custom-${toNameSlug(name)}`;
}

export const GENDER_LABELS: Record<NameGender, string> = {
  flicka: 'Flicknamn',
  pojke: 'Pojknamn',
  unisex: 'Könsneutralt',
};

export const ORIGIN_LABELS: Record<NameOrigin, string> = {
  svenskt: 'Svenskt',
  nordiskt: 'Nordiskt',
  engelskt: 'Internationellt',
};
