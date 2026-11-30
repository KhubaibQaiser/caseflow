/** A count with thousands separators, the same in every locale and on server and client. */
export const formatCount = (n: number) => n.toLocaleString('en-US');
