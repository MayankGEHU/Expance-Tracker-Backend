/** Maps `_id` → `id` and strips internal fields from every JSON response. */
export function applyJsonTransform(schema) {
  schema.set("toJSON", {
    virtuals: false,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.user;
      delete ret.createdAt;
      delete ret.updatedAt;
      return ret;
    },
  });
}

export const isValidId = (id) => typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
