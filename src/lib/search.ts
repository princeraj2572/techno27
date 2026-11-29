// Text typed into a search box, matched literally and case-insensitively.
// Escaping matters: "a+(" would otherwise throw, and a crafted pattern could hang the database.
export const literalRegex = (q: string) => new RegExp(q.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
