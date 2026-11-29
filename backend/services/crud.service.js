import { isValidId } from "../utils/mongoose.js";
import { notFound } from "../utils/AppError.js";

/**
 * Builds list/create/update/remove operations for a user-owned model.
 * Every query is scoped by `user`, so one account can never touch another's records.
 */
export function createCrudService(Model, { label, sort }) {
  const missing = () => notFound(`${label} not found`);

  return {
    list: (userId) => Model.find({ user: userId }).sort(sort),

    create: (userId, data) => Model.create({ ...data, user: userId }),

    async update(userId, id, data) {
      if (!isValidId(id)) throw missing();
      const doc = await Model.findOneAndUpdate({ _id: id, user: userId }, data, {
        new: true,
        runValidators: true,
      });
      if (!doc) throw missing();
      return doc;
    },

    async remove(userId, id) {
      if (!isValidId(id)) throw missing();
      const doc = await Model.findOneAndDelete({ _id: id, user: userId });
      if (!doc) throw missing();
    },
  };
}
