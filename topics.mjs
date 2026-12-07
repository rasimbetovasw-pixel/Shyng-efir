export const topics = [
  { id: 'percent', name: 'Проценттер', subject: 'Математика', icon: 'percent', color: 'purple', description: 'Санның пайызын және жеңілдікті есепте.', questions: [
    { text: '200 санының 25%-ы қанша?', options: ['25', '50', '75', '100'], answer: 1 },
    { type: 'image', text: 'Қай жолаққа «50%» деп қате жазылған?', options: ['Бірінші жолақ · 50%', 'Екінші жолақ · 50%', 'Үшінші жолақ · 50%'], bars: [50, 50, 75], answer: 2 },
    { text: '5 000 ₸ тұратын сөмкеге 20% жеңілдік жасалды. Жаңа бағасы қанша?', options: ['1 000 ₸', '3 500 ₸', '4 000 ₸', '4 500 ₸'], answer: 2 },
    { text: '80 санының 10%-ы қанша?', options: ['4', '8', '10', '18'], answer: 1 }
  ] },
  { id: 'history', name: 'Тәуелсіздік тарихы', subject: 'Қазақстан тарихы', icon: 'landmark', color: 'mint', description: 'Ел тарихындағы басты даталарды еске түсір.', questions: [
    { text: 'Қазақстан тәуелсіздігін қай жылы жариялады?', options: ['1989', '1990', '1991', '1993'], answer: 2 },
    { type: 'word', text: 'Қазақстан астанасының атауын құрастыр.', letters: ['Т', 'А', 'Н', 'С', 'А', 'А'], answer: 'АСТАНА' },
    { text: 'Қазақстанның ұлттық валютасы қашан айналымға енді?', options: ['1991', '1992', '1993', '1995'], answer: 2 },
    { text: 'Тәуелсіздік күні қай күні аталып өтеді?', options: ['25 қазан', '16 желтоқсан', '1 желтоқсан', '30 тамыз'], answer: 1 }
  ] },
  { id: 'english', name: 'Ағылшын етістіктері', subject: 'Ағылшын тілі', icon: 'languages', color: 'amber', description: 'Етістіктің дұрыс формасын жылдам тап.', questions: [
    { text: '“Go” етістігінің Past Simple формасын тап.', options: ['Goed', 'Gone', 'Went', 'Going'], answer: 2 },
    { type: 'word', text: '“Оқу” деген ағылшын етістігін құрастыр.', letters: ['D', 'A', 'R', 'E'], answer: 'READ' },
    { text: 'She ___ to school every day.', options: ['go', 'goes', 'went', 'going'], answer: 1 },
    { text: '“Write” етістігінің Past Simple формасы қандай?', options: ['Wrote', 'Written', 'Writes', 'Writing'], answer: 0 }
  ] }
];

export const modes = {
  raid: { name: 'Рейд', icon: 'zap', description: 'Әр оқушы өз қарқынымен жауап береді.' },
  storm: { name: 'Штурм', icon: 'swords', description: 'Дұрыс жауаптар ортақ босстың күшін азайтады.' }
};
