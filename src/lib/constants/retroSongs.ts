export interface RetroSong {
  id: string;
  title: string;
  artist: string;
  url: string;
  year: string;
}

export const RETRO_CLASSICAL_SONGS: RetroSong[] = [
  {
    id: 'moonlight-sonata',
    title: 'Moonlight Sonata',
    artist: 'Ludwig van Beethoven',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    year: '1801'
  },
  {
    id: 'fur-elise',
    title: 'Für Elise',
    artist: 'Ludwig van Beethoven',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    year: '1810'
  },
  {
    id: 'swan-lake',
    title: 'Swan Lake',
    artist: 'Pyotr Ilyich Tchaikovsky',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    year: '1876'
  },
  {
    id: 'canon-in-d',
    title: 'Canon in D',
    artist: 'Johann Pachelbel',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    year: '1680'
  },
  {
    id: 'spring-vivaldi',
    title: 'Spring (The Four Seasons)',
    artist: 'Antonio Vivaldi',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    year: '1725'
  },
  {
    id: 'clair-de-lune',
    title: 'Clair de Lune',
    artist: 'Claude Debussy',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
    year: '1905'
  },
  {
    id: 'nocturne-op9',
    title: 'Nocturne Op. 9 No. 2',
    artist: 'Frédéric Chopin',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
    year: '1832'
  },
  {
    id: 'eine-kleine',
    title: 'Eine kleine Nachtmusik',
    artist: 'Wolfgang Amadeus Mozart',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    year: '1787'
  }
];
