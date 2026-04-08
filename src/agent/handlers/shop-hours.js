const WEEKLY_HOURS = {
  monday: 'closed',
  tuesday: '10am to 6pm',
  wednesday: '10am to 6pm',
  thursday: '10am to 8pm',
  friday: '10am to 6pm',
  saturday: '9am to 6pm',
  sunday: '11am to 4pm',
};

const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export async function handleShopHours() {
  const today = DAY_NAMES[new Date().getDay()];
  const hoursToday = WEEKLY_HOURS[today];
  if (hoursToday === 'closed') {
    return {
      text: `We are closed today. Our next opening is Tuesday, 10am to 6pm.`,
    };
  }
  return {
    text: `We are open today ${hoursToday}. The full week: Tuesday to Friday 10 to 6, Thursday until 8, Saturday 9 to 6, Sunday 11 to 4, closed Mondays.`,
  };
}
