export const contactTopics = {
  general: 'General question',
  account: 'Account or sign-in help',
  problem: 'Problem or test case',
  bug: 'Website bug',
  feedback: 'Feedback or suggestion',
  accessibility: 'Accessibility',
  privacy: 'Privacy or data request',
};

export const messageLimit = 3000;
export const messageMinimum = 10;

export function validateContact({ email, topic, message }) {
  if (!Object.hasOwn(contactTopics, topic)) return 'Choose a topic from the list.';
  if (email.length > 254 || !/^[^\s@,;<>]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
    return 'Enter a valid reply email address.';
  }
  if (message.length < messageMinimum || message.length > messageLimit) {
    return 'Write between ' + messageMinimum + ' and ' + messageLimit + ' characters in your message.';
  }
  return '';
}
