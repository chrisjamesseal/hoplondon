import { songText } from './build'

// Songs that come with the app. All are old enough to be out of copyright. A note with no length lasts 1 beat.

export type LibrarySong = { id: string; title: string; by: string; text: string }

const song = (id: string, title: string, by: string, time: string, tempo: number, notes: string): LibrarySong => ({ id, title, by, text: songText(title, time, tempo, notes) })

const JINGLE = 'E4 E4 E4:2 / E4 E4 E4:2 / E4 G4 C4:1.5 D4:0.5 / E4:4 / F4 F4 F4:1.5 F4:0.5 / F4 E4 E4 E4:0.5 E4:0.5 /'
const MOUNTAIN =
  'A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5 / D#5:0.5 B4:0.5 D#5 D5:0.5 Bb4:0.5 D5 / A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:0.5 A5:0.5 / G5:0.5 E5:0.5 C5:0.5 E5:0.5 G5:2 /'

export const LIBRARY: LibrarySong[] = [
  song('ode-to-joy', 'Ode to Joy', 'Beethoven', '4/4', 100,
    'B4 B4 C5 D5 / D5 C5 B4 A4 / G4 G4 A4 B4 / B4:1.5 A4:0.5 A4:2 / B4 B4 C5 D5 / D5 C5 B4 A4 / G4 G4 A4 B4 / A4:1.5 G4:0.5 G4:2 / A4 A4 B4 G4 / A4 B4:0.5 C5:0.5 B4 G4 / A4 B4:0.5 C5:0.5 B4 A4 / G4 A4 D4:2 / B4 B4 C5 D5 / D5 C5 B4 A4 / G4 G4 A4 B4 / A4:1.5 G4:0.5 G4:2 /'),
  song('fur-elise', 'Für Elise', 'Beethoven', '3/4', 110,
    'E5:0.5 D#5:0.5 / E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 / A4 R:0.5 C4:0.5 E4:0.5 A4:0.5 / B4 R:0.5 E4:0.5 G#4:0.5 B4:0.5 / C5 R:0.5 E4:0.5 E5:0.5 D#5:0.5 / E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 / A4 R:0.5 C4:0.5 E4:0.5 A4:0.5 / B4 R:0.5 E4:0.5 C5:0.5 B4:0.5 / A4:2 /'),
  song('happy-birthday', 'Happy Birthday', 'Traditional', '3/4', 100,
    'C4:0.5 C4:0.5 / D4 C4 F4 / E4:2 C4:0.5 C4:0.5 / D4 C4 G4 / F4:2 C4:0.5 C4:0.5 / C5 A4 F4 / E4 D4 Bb4:0.5 Bb4:0.5 / A4 F4 G4 / F4:2 /'),
  song('greensleeves', 'Greensleeves', 'Traditional', '3/4', 110,
    'A4 / C5:2 D5 / E5:1.5 F5:0.5 E5 / D5:2 B4 / G4:1.5 A4:0.5 B4 / C5:2 A4 / A4:1.5 G#4:0.5 A4 / B4:2 G#4 / E4:2 A4 / C5:2 D5 / E5:1.5 F5:0.5 E5 / D5:2 B4 / G4:1.5 A4:0.5 B4 / C5:1.5 B4:0.5 A4 / G#4:1.5 F#4:0.5 G#4 / A4:3 / ~A4:3 / G5:3 / G5:1.5 F#5:0.5 E5 / D5:2 B4 / G4:1.5 A4:0.5 B4 / C5:2 A4 / A4:1.5 G#4:0.5 A4 / B4:2 G#4 / E4:3 / G5:3 / G5:1.5 F#5:0.5 E5 / D5:2 B4 / G4:1.5 A4:0.5 B4 / C5:1.5 B4:0.5 A4 / G#4:1.5 F#4:0.5 G#4 / A4:3 / ~A4:2 /'),
  song('amazing-grace', 'Amazing Grace', 'Traditional', '3/4', 90,
    'D4 / G4:2 B4:0.5 G4:0.5 / B4:2 A4 / G4:2 E4 / D4:2 D4 / G4:2 B4:0.5 G4:0.5 / B4:2 A4 / D5:3 / ~D5:2 B4 / D5:2 B4:0.5 G4:0.5 / B4:2 A4 / G4:2 E4 / D4:2 D4 / G4:2 B4:0.5 G4:0.5 / B4:2 A4 / G4:3 / ~G4:2 /'),
  song('mountain-king', 'In the Hall of the Mountain King', 'Grieg', '4/4', 110, `${MOUNTAIN} ${MOUNTAIN}`),
  song('spring', 'Spring (opening)', 'Vivaldi', '4/4', 100,
    'C4 / E4 E4 E4 D4:0.5 C4:0.5 / G4:3 G4:0.5 F4:0.5 / E4 E4 E4 D4:0.5 C4:0.5 / G4:3 G4:0.5 F4:0.5 / E4 F4:0.5 G4:0.5 F4 E4 / D4:3 /'),
  song('auld-lang-syne', 'Auld Lang Syne', 'Traditional', '4/4', 90,
    'C4 / F4:1.5 F4:0.5 F4 A4 / G4:1.5 F4:0.5 G4 A4 / F4:1.5 F4:0.5 A4 C5 / D5:3 D5 / C5:1.5 A4:0.5 A4 F4 / G4:1.5 F4:0.5 G4 A4 / F4:1.5 D4:0.5 D4 C4 / F4:3 D5 / C5:1.5 A4:0.5 A4 F4 / G4:1.5 F4:0.5 G4 D5 / C5:1.5 A4:0.5 A4 C5 / D5:3 D5 / C5:1.5 A4:0.5 A4 F4 / G4:1.5 F4:0.5 G4 A4 / F4:1.5 D4:0.5 D4 C4 / F4:3 /'),
  song('jingle-bells', 'Jingle Bells', 'Pierpont', '4/4', 120, `${JINGLE} E4 D4 D4 E4 / D4:2 G4:2 / ${JINGLE} G4 G4 F4 D4 / C4:4 /`),
  song('silent-night', 'Silent Night', 'Gruber', '3/4', 80,
    'G4:1.5 A4:0.5 G4 / E4:3 / G4:1.5 A4:0.5 G4 / E4:3 / D5:2 D5 / B4:3 / C5:2 C5 / G4:3 / A4:2 A4 / C5:1.5 B4:0.5 A4 / G4:1.5 A4:0.5 G4 / E4:3 / A4:2 A4 / C5:1.5 B4:0.5 A4 / G4:1.5 A4:0.5 G4 / E4:3 / D5:2 D5 / F5:1.5 D5:0.5 B4 / C5:3 / E5:3 / C5:1.5 G4:0.5 E4 / G4:1.5 F4:0.5 D4 / C4:3 /'),
  song('we-wish-you', 'We Wish You a Merry Christmas', 'Traditional', '3/4', 120,
    'D4 / G4 G4:0.5 A4:0.5 G4:0.5 F#4:0.5 / E4 E4 E4 / A4 A4:0.5 B4:0.5 A4:0.5 G4:0.5 / F#4 D4 D4 / B4 B4:0.5 C5:0.5 B4:0.5 A4:0.5 / G4 E4 D4:0.5 D4:0.5 / E4 A4 F#4 / G4:2 D4 / G4 G4 G4 / F#4:2 F#4 / G4 F#4 E4 / D4:2 A4 / B4 A4 G4 / D5 D4 D4:0.5 D4:0.5 / E4 A4 F#4 / G4:2 /'),
  song('deck-the-halls', 'Deck the Halls', 'Traditional', '4/4', 120,
    'G4:1.5 F4:0.5 E4 D4 / C4 D4 E4 C4 / D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 / C4 B3 C4:2 / G4:1.5 F4:0.5 E4 D4 / C4 D4 E4 C4 / D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 / C4 B3 C4:2 / D4:1.5 E4:0.5 F4 D4 / E4:1.5 F4:0.5 G4 D4 / E4:0.5 F#4:0.5 G4 A4:0.5 B4:0.5 C5 / B4 A4 G4:2 / G4:1.5 F4:0.5 E4 D4 / C4 D4 E4 C4 / A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:1.5 F4:0.5 / E4 D4 C4:2 /'),
  song('joy-to-the-world', 'Joy to the World', 'Traditional', '4/4', 110,
    'C5:2 B4:1.5 A4:0.5 / G4:3 F4 / E4:2 D4:2 / C4:3 G4 / A4:3 A4 / B4:3 B4 / C5:3 C5 / C5 B4 A4 G4 / G4:1.5 F4:0.5 E4 C5 / C5 B4 A4 G4 / G4:1.5 F4:0.5 E4 E4 / E4 E4 E4 E4:0.5 F4:0.5 / G4:3 F4:0.5 E4:0.5 / D4 D4 D4 D4:0.5 E4:0.5 / F4:3 E4:0.5 D4:0.5 / C4 C5:2 A4 / G4:1.5 F4:0.5 E4 F4 / E4:2 D4:2 / C4:4 /'),
  song('good-king-wenceslas', 'Good King Wenceslas', 'Traditional', '4/4', 120,
    'C4 C4 C4 D4 / C4 C4 G3:2 / A3 G3 A3 B3 / C4:2 C4:2 / C4 C4 C4 D4 / C4 C4 G3:2 / A3 G3 A3 B3 / C4:2 C4:2 / G4 F4 E4 D4 / E4 D4 C4:2 / A3 G3 A3 B3 / C4:2 C4:2 / G3 G3 A3 B3 / C4 C4 D4:2 / G4 F4 E4 D4 / C4:2 F4:2 / C4:4 /'),
  song('o-christmas-tree', 'O Christmas Tree', 'Traditional', '3/4', 90,
    'C4 / F4:0.75 F4:0.25 F4:1.5 G4:0.5 / A4:0.75 A4:0.25 A4:1.5 A4:0.5 / G4:0.5 A4:0.5 Bb4 E4 / G4 F4 C4 / F4:0.75 F4:0.25 F4:1.5 G4:0.5 / A4:0.75 A4:0.25 A4:1.5 A4:0.5 / G4:0.5 A4:0.5 Bb4 E4 / G4 F4 R:0.5 C5:0.5 / C5:0.5 A4:0.5 D5:1.5 C5:0.5 / C5:0.5 Bb4:0.5 Bb4:1.5 Bb4:0.5 / Bb4:0.5 G4:0.5 C5:1.5 Bb4:0.5 / Bb4:0.5 A4:0.5 A4 C4 / F4:0.75 F4:0.25 F4:1.5 G4:0.5 / A4:0.75 A4:0.25 A4:1.5 A4:0.5 / G4:0.5 A4:0.5 Bb4 E4 / G4 F4 /'),
  song('blue-danube', 'The Blue Danube', 'Strauss', '3/4', 140,
    'C4 / C4 E4 G4 / G4:2 G5 / G5:2 E5 / E5:2 C4 / C4 E4 G4 / G4:2 G5 / G5:2 F5 / F5:2 B3 / B3 D4 A4 / A4:2 A5 / A5:2 F5 / F5:2 B3 / B3 D4 A4 / A4:2 A5 / A5:2 E5 / E5:2 /'),
  song('new-world', 'New World Symphony', 'Dvořák', '4/4', 60,
    'E4:0.75 G4:0.25 G4 E4:0.75 D4:0.25 C4 / D4:0.75 E4:0.25 G4:0.75 E4:0.25 D4:2 / E4:0.75 G4:0.25 G4 E4:0.75 D4:0.25 C4 / D4:0.75 E4:0.25 D4:0.75 C4:0.25 C4:2 /'),
  song('canon', 'Canon in D', 'Pachelbel', '4/4', 80,
    'F#5:2 E5:2 / D5:2 C#5:2 / B4:2 A4:2 / B4:2 C#5:2 / D5:2 C#5:2 / B4:2 A4:2 / G4:2 F#4:2 / G4:2 E4:2 / D4 F#4 A4 G4 / F#4 D4 F#4 E4 / D4 B3 D4 A4 / G4 B4 A4 G4 / F#4:4 /'),
  song('moonlight', 'Moonlight Sonata', 'Beethoven', '12/8', 84,
    'G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 E4:0.5 / G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 E4:0.5 / A3:0.5 C#4:0.5 E4:0.5 A3:0.5 C#4:0.5 E4:0.5 A3:0.5 D4:0.5 F#4:0.5 A3:0.5 D4:0.5 F#4:0.5 / G#3:0.5 C4:0.5 F#4:0.5 G#3:0.5 C#4:0.5 E4:0.5 G#3:0.5 C#4:0.5 D#4:0.5 F#3:0.5 C4:0.5 D#4:0.5 / C#4:6 /'),
  song('swan-lake', 'Swan Lake', 'Tchaikovsky', '4/4', 80,
    'E5:2 A4:0.5 B4:0.5 C5:0.5 D5:0.5 / E5:1.5 C5:0.5 E5:1.5 C5:0.5 / E5:1.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 C5:0.5 / A4:2.5 D5:0.5 C5:0.5 B4:0.5 / E5:2 A4:0.5 B4:0.5 C5:0.5 D5:0.5 / E5:1.5 C5:0.5 E5:1.5 C5:0.5 / E5:1.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 C5:0.5 / A4:4 /'),
  song('danny-boy', 'Danny Boy', 'Traditional', '4/4', 72,
    'B3:0.5 C4:0.5 D4:0.5 / E4:1.5 D4:0.5 E4:0.5 A4:0.5 G4:0.5 E4:0.5 / D4:0.5 C4:0.5 A3:1.5 C4:0.5 E4:0.5 F4:0.5 / G4:1.5 A4:0.5 G4:0.5 E4:0.5 C4:0.5 E4:0.5 / D4:2.5 B3:0.5 C4:0.5 D4:0.5 / E4:1.5 D4:0.5 E4:0.5 A4:0.5 G4:0.5 E4:0.5 / D4:0.5 C4:0.5 A3:1.5 B3:0.5 C4:0.5 D4:0.5 / E4:1.5 F4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.5 / C4:2.5 G4:0.5 A4:0.5 B4:0.5 / C5:1.5 B4:0.5 B4:0.5 A4:0.5 G4:0.5 A4:0.5 / G4:0.5 E4:0.5 C4:1.5 G4:0.5 A4:0.5 B4:0.5 / C5:1.5 B4:0.5 B4:0.5 A4:0.5 G4:0.5 E4:0.5 / D4:2.5 G4:0.5 G4:0.5 G4:0.5 / E5:1.5 D5:0.5 D5:0.5 C5:0.5 A4:0.5 C5:0.5 / G4:0.5 E4:0.5 C4:1.5 B3:0.5 C4:0.5 D4:0.5 / E4:1.5 A4:0.5 G4:0.5 E4:0.5 D4:0.5 C4:0.5 / A3:1 B3:1 C4:2 /'),
  song('brahms-lullaby', 'Lullaby', 'Brahms', '3/4', 76,
    'E4:0.5 E4:0.5 / G4:1.5 E4:0.5 E4 / G4:2 E4:0.5 G4:0.5 / C5 B4:1.5 A4:0.5 / A4 G4 D4:0.5 E4:0.5 / F4 D4 D4:0.5 E4:0.5 / F4:2 D4:0.5 F4:0.5 / B4:0.5 A4:0.5 G4 B4 / C5:2 C4:0.5 C4:0.5 / C5:2 A4:0.5 F4:0.5 / G4:2 E4:0.5 C4:0.5 / F4 G4 A4 / G4:2 C4:0.5 C4:0.5 / C5:2 A4:0.5 F4:0.5 / G4:2 E4:0.5 C4:0.5 / F4 E4 D4 / C4:2 /'),
  song('morning-mood', 'Morning Mood', 'Grieg', '6/8', 60,
    'G4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.5 E4:0.5 / G4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.25 E4:0.25 D4:0.25 E4:0.25 / G4:0.5 E4:0.5 G4:0.5 A4:0.5 E4:0.5 A4:0.5 / G4:0.5 E4:0.5 D4:0.5 C4:1.5 / G4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.5 E4:0.5 / G4:0.5 E4:0.5 D4:0.5 C4:0.5 D4:0.25 E4:0.25 D4:0.25 E4:0.25 / G4:0.5 E4:0.5 G4:0.5 A4:0.5 E4:0.5 A4:0.5 / G4:0.5 E4:0.5 D4:0.5 C4:1.5 /'),
  song('jesu-joy', 'Jesu, Joy of Man’s Desiring', 'Bach', '9/8', 90,
    'R:0.5 G4:0.5 A4:0.5 B4:0.5 D5:0.5 C5:0.5 C5:0.5 E5:0.5 D5:0.5 / D5:0.5 G5:0.5 F#5:0.5 G5:0.5 D5:0.5 B4:0.5 G4:0.5 A4:0.5 B4:0.5 / C5:0.5 D5:0.5 E5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4:0.5 G4:0.5 / F#4:0.5 G4:0.5 A4:0.5 D4:0.5 F#4:0.5 A4:0.5 C5:0.5 B4:0.5 A4:0.5 / B4:0.5 G4:0.5 A4:0.5 B4:0.5 D5:0.5 C5:0.5 C5:0.5 E5:0.5 D5:0.5 / D5:0.5 G5:0.5 F#5:0.5 G5:0.5 D5:0.5 B4:0.5 G4:0.5 A4:0.5 B4:0.5 / E4:0.5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 G4:0.5 D4:0.5 G4:0.5 F#4:0.5 / G4:4.5 /'),
  song('the-saints', 'When the Saints Go Marching In', 'Traditional', '4/4', 140,
    'C4 E4 F4 / G4:4 / R C4 E4 F4 / G4:4 / R C4 E4 F4 / G4:2 E4:2 / C4:2 E4:2 / D4:4 / R E4 E4 D4 / C4:3 C4 / E4:2 G4 G4 / F4:4 / R:2 E4 F4 / G4:2 E4:2 / C4:2 D4:2 / C4:4 /'),
  song('daisy-bell', 'Daisy Bell', 'Dacre', '3/4', 150,
    'G4:3 / E4:3 / C4:3 / G3:3 / A3 B3 C4 / A3:2 C4 / G3:3 / ~G3:3 / D4:3 / G4:3 / E4:3 / C4:3 / A3 B3 C4 / D4:2 E4 / D4:3 / ~D4:2 E4 / F4 E4 D4 / G4:2 E4 / D4 C4:2 / ~C4:2 D4 / E4:2 C4 / A3:2 C4 / A3 G3:2 / ~G3:2 G3 / C4:2 E4 / D4:2 G3 / C4:2 E4 / D4 E4 F4 / G4 E4 C4 / D4:2 G3 / C4:3 /'),
  song('scarborough-fair', 'Scarborough Fair', 'Traditional', '3/4', 110,
    'A4:2 A4 / E5:2 E5 / B4:1.5 C5:0.5 B4 / A4:3 / R E5 G5 / A5:2 G5 / E5 F#5 D5 / E5:3 / ~E5:2 A5 / A5:2 A5 / G5:2 E5 / E5 D5 C5 / B4 G4:2 / A4:2 E5 / D5:2 C5 / B4 A4 G4 / A4:3 /'),
  song('funeral-march', 'Funeral March', 'Chopin', '4/4', 60,
    'A4 A4:0.75 A4:0.25 A4:2 / C5:0.75 B4:0.25 B4:0.75 A4:0.25 A4:0.75 G#4:0.25 A4 / A4 A4:0.75 A4:0.25 A4:2 / C5:0.75 B4:0.25 B4:0.75 A4:0.25 A4:0.75 G#4:0.25 A4 /'),
]

export type Season = { id: string; label: string; from: string; to: string; songs: string[] }

// Month and day, so they come round every year with nothing to top up. Together they cover the whole year.
export const SEASONS: Season[] = [
  { id: 'new-year', label: 'New Year and Burns Night', from: '12-27', to: '01-31', songs: ['auld-lang-syne', 'blue-danube', 'ode-to-joy', 'new-world'] },
  { id: 'valentines', label: 'Valentine’s Day', from: '02-01', to: '02-29', songs: ['canon', 'moonlight', 'greensleeves', 'swan-lake', 'fur-elise'] },
  { id: 'mothers-day', label: 'Mother’s Day and St Patrick’s', from: '03-01', to: '03-17', songs: ['danny-boy', 'brahms-lullaby', 'amazing-grace', 'morning-mood'] },
  { id: 'spring', label: 'Spring and Easter', from: '03-18', to: '05-31', songs: ['spring', 'jesu-joy', 'morning-mood', 'canon', 'amazing-grace'] },
  { id: 'summer', label: 'Summer', from: '06-01', to: '08-31', songs: ['the-saints', 'daisy-bell', 'ode-to-joy', 'greensleeves', 'blue-danube'] },
  { id: 'autumn', label: 'Autumn', from: '09-01', to: '09-30', songs: ['scarborough-fair', 'new-world', 'swan-lake', 'greensleeves'] },
  { id: 'halloween', label: 'Halloween', from: '10-01', to: '10-31', songs: ['mountain-king', 'funeral-march', 'moonlight', 'fur-elise'] },
  { id: 'christmas', label: 'Christmas', from: '11-01', to: '12-26', songs: ['jingle-bells', 'silent-night', 'we-wish-you', 'deck-the-halls', 'joy-to-the-world', 'good-king-wenceslas', 'o-christmas-tree'] },
]

/** apple is the track whose free 30 second preview plays in the app, spotify is where the full track opens */
/** date is a full date, or for films the player adds a year or nothing */
export type Film = { id: string; film: string; date: string; theme?: string; poster?: string; apple?: number; spotify?: string }

const tmdb = (id: string) => `https://image.tmdb.org/t/p/w342/${id}.jpg`

// Film themes are in copyright, so the app points to the tune and the player adds their own sheet music.
export const FILMS: Film[] = [
  { id: 'sonic-4', film: 'Sonic the Hedgehog 4', date: '2027-03-19', theme: 'Green Hill Zone', poster: tmdb('fszzCq8FHAw0Z5aTu9EuRtcpDuP'), apple: 1571062434, spotify: '2ZbJuTlSK9TYokeza42cmR' },
  { id: 'zelda', film: 'The Legend of Zelda', date: '2027-05-07', theme: 'The Legend of Zelda main theme', poster: tmdb('9qA9JEwEKbnkLuy03uPiRUpdHZ'), apple: 1454283630, spotify: '1PjFagI3HqtqHbQ71vYdY2' },
  { id: 'star-wars-starfighter', film: 'Star Wars: Starfighter', date: '2027-05-28', theme: 'Star Wars main theme', poster: tmdb('rUK3Q0MvGoUHmqh2ARsmyEWJGZZ'), apple: 1375814284, spotify: '7na3k9zMLujSPoVjiH5voz' },
  { id: 'httyd-2', film: 'How to Train Your Dragon 2', date: '2027-06-11', theme: 'Test Drive', poster: tmdb('cCWu39xB8P5SFRCaCxgkzmxy9jE'), apple: 1440755450, spotify: '2QTDuJIGKUjR7E2Q6KupIh' },
  { id: 'shrek-5', film: 'Shrek 5', date: '2027-06-30', theme: 'Fairytale', poster: tmdb('8XwmMjwiQ91Rm0eU4AcxyFA3XUZ'), apple: 1440651667, spotify: '1e3hPMCGrwPXYZ1DQhsiCE' },
  { id: 'frozen-3', film: 'Frozen 3', date: '2027-11-26', theme: 'Let It Go', poster: tmdb('g0TIDHZoVNtMIRYVHPncMxqSlOR'), apple: 1440618281, spotify: '3lUj29hvaz5tiuF7qHliJp' },
]

const wiki = (path: string) => `https://upload.wikimedia.org/wikipedia/en/${path}`

/** Chris's favourites. Each has the day (month and day) it turns up, and the latest three show, so they last all year, every year */
export const FAVOURITES: (Film & { from: string })[] = [
  { id: 'shawshank', from: '01-01', film: 'The Shawshank Redemption', date: '1994', theme: 'End Title', poster: wiki('8/81/ShawshankRedemptionMoviePoster.jpg'), apple: 331545700, spotify: '5qWFRThiYrdNTFAkvGnlwc' },
  { id: 'parasite', from: '01-14', film: 'Parasite', date: '2019', theme: 'The Belt of Faith', poster: wiki('5/53/Parasite_%282019_film%29.png'), apple: 1604151176, spotify: '11KMQy878e4KUhb83110fa' },
  { id: 'about-time', from: '01-22', film: 'About Time', date: '2013', theme: 'How Long Will I Love You', poster: wiki('7/7c/About_Time_%282013_film%29_Poster.jpg'), apple: 1440779199, spotify: '3X003bO0MMxXEsJJxidiig' },
  { id: 'past-lives', from: '01-27', film: 'Past Lives', date: '2023', theme: 'Quiet Eyes', poster: wiki('d/da/Past_Lives_film_poster.png'), apple: 6789144484, spotify: '2r1pq34i8ddPXyxvfqDBCG' },
  { id: 'la-la-land', from: '02-01', film: 'La La Land', date: '2016', theme: 'Mia & Sebastian’s Theme', poster: wiki('a/ab/La_La_Land_%28film%29.png'), apple: 1440863816, spotify: '1Vk4yRsz0iBzDiZEoFMQyv' },
  { id: 'kneecap', from: '03-01', film: 'Kneecap', date: '2024', theme: 'Sick in the Head', poster: wiki('4/4f/Kneecap_poster.jpg'), apple: 1764598246, spotify: '68BdSOmA7qvEbMF9w6juyo' },
  { id: 'departed', from: '03-10', film: 'The Departed', date: '2006', theme: 'I’m Shipping Up to Boston', poster: wiki('5/50/Departed234.jpg'), apple: 200692683, spotify: '7rSERmjAT38lC5QhJ8hnQc' },
  { id: 'i-swear', from: '03-24', film: 'I Swear', date: '2025', theme: 'Stop Crying Your Heart Out', poster: wiki('5/57/I_Swear_film_poster.jpg'), apple: 1517508236, spotify: '5YciOakY5dB5dULkiLdCaf' },
  { id: 'sing-sing', from: '04-07', film: 'Sing Sing', date: '2023', theme: 'Like a Bird', poster: wiki('b/b2/Sing_Sing_poster.jpeg'), apple: 6790851195 },
  { id: 'gladiator', from: '04-21', film: 'Gladiator', date: '2000', theme: 'Now We Are Free', poster: wiki('f/fb/Gladiator_%282000_film_poster%29.png'), apple: 1440563274, spotify: '1ucCVtG5dKmgvCnXHAnhR9' },
  { id: 'raiders', from: '05-05', film: 'Raiders of the Lost Ark', date: '1981', theme: 'Raiders March', poster: wiki('4/4c/Raiders_of_the_Lost_Ark.jpg'), apple: 1400941657, spotify: '5duZVZ4m1TaJDTCbeHG8TG' },
  { id: 'last-crusade', from: '05-19', film: 'Indiana Jones and the Last Crusade', date: '1989', theme: 'Scherzo for Motorcycle and Orchestra', poster: wiki('8/8c/Indiana_Jones_and_the_Last_Crusade.png'), apple: 1400943188, spotify: '2LWw1ntySZ43C3LoT9LVcp' },
  { id: 'dune-2', from: '06-02', film: 'Dune: Part Two', date: '2024', theme: 'A Time of Quiet Between the Storms', poster: wiki('5/52/Dune_Part_Two_poster.jpeg'), apple: 1732116471, spotify: '7lG5m4JN0exualOkghSNXq' },
  { id: 'toy-story-5', from: '06-16', film: 'Toy Story 5', date: '2026', theme: 'You’ve Got a Friend in Me', poster: wiki('0/08/Toy_Story_5_poster.jpg'), apple: 1442985861, spotify: '6lXQWATvzJE5nnuztROJIi' },
  { id: 'ready-player-one', from: '06-30', film: 'Ready Player One', date: '2018', theme: 'The Oasis', poster: wiki('7/74/Ready_Player_One_%28film%29.png'), apple: 1355763731, spotify: '5eGQFygUDfwA19ZnFps7de' },
  { id: 'odyssey', from: '07-14', film: 'The Odyssey', date: '2026', theme: 'Odysseus', poster: wiki('9/90/The_Odyssey_%282026_film%29_poster.jpg'), apple: 6789293873, spotify: '4cNfcmyCGw53tOSOsRI3z8' },
  { id: 'kill-bill-2', from: '07-28', film: 'Kill Bill: Vol. 2', date: '2004', theme: 'Malagueña Salerosa', poster: wiki('c/c4/Kill_Bill_Volume_2.png'), apple: 389756233, spotify: '0sw9O3kwzxtcgEBXD0MBPg' },
  { id: 'you-can-see-everything', from: '08-18', film: 'You Can See Everything', date: '2026', theme: 'You Can See Everything', poster: wiki('9/9d/You_Can_See_Everything_poster.jpeg'), apple: 6817262492, spotify: '7Ho0LUji6KNmgOulz98o27' },
  { id: 'one-battle', from: '09-08', film: 'One Battle After Another', date: '2025', theme: 'One Battle After Another', poster: wiki('5/5d/One_Battle_After_Another.jpg'), apple: 1839519405, spotify: '6EHDDNtnruYmF5Ft9OMacZ' },
  { id: 'zodiac', from: '10-01', film: 'Zodiac', date: '2007', theme: 'Graysmith’s Theme', poster: wiki('3/3a/Zodiac2007Poster.jpg'), apple: 1443455782, spotify: '6dhs5IjlQmffrIPmqIvgEA' },
  { id: 'silence-of-the-lambs', from: '10-08', film: 'The Silence of the Lambs', date: '1991', theme: 'Main Title', poster: wiki('8/86/The_Silence_of_the_Lambs_poster.jpg'), apple: 1443219466, spotify: '3HLXyEV85Ry573An1J23nC' },
  { id: 'bones-and-all', from: '10-15', film: 'Bones and All', date: '2022', theme: '(You Made It Feel Like) Home', poster: wiki('5/5f/Bones_and_All.jpg'), apple: 1652525489, spotify: '2zNqNumuG7zNBhM5yUUxLo' },
  { id: 'prisoners', from: '11-05', film: 'Prisoners', date: '2013', theme: 'The Candlelight Vigil', poster: wiki('6/63/Prisoners2013Poster.jpg'), apple: 1455258934, spotify: '109AftOEye10Xdhotqc2bN' },
  { id: 'mary-poppins', from: '11-19', film: 'Mary Poppins', date: '1964', theme: 'Chim Chim Cher-ee', poster: wiki('7/78/Marypoppins.jpg'), apple: 1440796680, spotify: '0IKYsgkoaylTKGzrlfrpu7' },
  { id: 'ratatouille', from: '12-01', film: 'Ratatouille', date: '2007', theme: 'Le Festin', poster: wiki('5/50/RatatouillePoster.jpg'), apple: 712408739, spotify: '5UpT5QpOwPFlNi9mka9LyZ' },
  { id: 'incredibles', from: '12-12', film: 'The Incredibles', date: '2004', theme: 'The Incredits', poster: wiki('2/27/The_Incredibles_%282004_animated_feature_film%29.jpg'), apple: 1440783355, spotify: '3M7GXKcmP9WzW8zoOeTSTJ' },
]

/** Every film Leap knows, favourites first */
export const ALL_FILMS: Film[] = [...FAVOURITES, ...FILMS]

const two = (n: number) => String(n).padStart(2, '0')

/** Easter Sunday, worked out for any year */
export function easter(y: number): Date {
  const c = Math.floor(y / 100)
  const g = y % 19
  const h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11))
  const j = (y + Math.floor(y / 4) + i + 2 - c + Math.floor(c / 4)) % 7
  return new Date(y, 2, 28 + i - j)
}

export function seasonOn(d: Date): Season {
  const k = `${two(d.getMonth() + 1)}-${two(d.getDate())}`
  // UK Mother's Day is three weeks before Easter, so it can fall after St Patrick's
  const mothers = easter(d.getFullYear())
  mothers.setDate(mothers.getDate() - 20)
  if (d.getMonth() >= 2 && d < mothers) return SEASONS.find((s) => s.id === 'mothers-day')!
  return SEASONS.find((s) => (s.from <= s.to ? k >= s.from && k <= s.to : k >= s.from || k <= s.to))!
}

/** Three of the season's songs, moving along by one every Monday so there is something new each week */
export function seasonSongs(d: Date, hidden: string[] = []): string[] {
  const { songs } = seasonOn(d)
  // Day 4 was the first Monday of 1970
  const week = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - 4) / 7)
  return songs.map((_, i) => songs[(week + i) % songs.length]).filter((id) => !hidden.includes(id)).slice(0, 3)
}

/** Favourites with a linked song, then the three that turned up most recently, newest first */
export function favouritesOn(d: Date, linked: string[] = []): Film[] {
  const k = `${two(d.getMonth() + 1)}-${two(d.getDate())}`
  const have = FAVOURITES.filter((f) => linked.includes(f.id))
  const out = FAVOURITES.filter((f) => f.from <= k).length
  // Early in January the last ones of December are still up
  const now = [1, 2, 3].map((n) => FAVOURITES[(out - n + FAVOURITES.length) % FAVOURITES.length])
  return [...have, ...now.filter((f) => !have.includes(f))]
}

/** Films with a linked song, then the next three. A film counts as new until six weeks after it comes out. */
export function filmsOn(d: Date, mine: Film[] = [], linked: string[] = [], hidden: string[] = []): (Film & { out: boolean })[] {
  const day = (x: Date) => `${x.getFullYear()}-${two(x.getMonth() + 1)}-${two(x.getDate())}`
  const since = new Date(d)
  since.setDate(since.getDate() - 42)
  const all = [...FILMS, ...mine].filter((f) => !hidden.includes(f.id)).sort((a, b) => a.date.localeCompare(b.date))
  const have = all.filter((f) => linked.includes(f.id))
  const next = FILMS.filter((f) => all.includes(f) && !linked.includes(f.id) && f.date >= day(since)).slice(0, 3)
  return [...have, ...next].map((f) => ({ ...f, out: f.date <= day(d) }))
}
