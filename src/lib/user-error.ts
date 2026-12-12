/** An error whose message is written for the person using the site. Production hides messages thrown from
 *  server actions, so actions catch this and return the message instead. */
export class UserError extends Error {}
