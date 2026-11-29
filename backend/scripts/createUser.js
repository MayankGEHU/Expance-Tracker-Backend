// Usage: npm run create-user -- "Name" email@example.com password [light|dark]
// The frontend has no sign-up screen, so accounts are created here.
import { connectDB, disconnectDB } from "../utils/db.js";
import { userService } from "../services/user.service.js";
import { User } from "../models/User.js";

const [name, email, password, theme = "dark"] = process.argv.slice(2);

if (!name || !email || !password) {
  console.error('Usage: npm run create-user -- "Name" email@example.com password [light|dark]');
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

try {
  await connectDB();
  await User.init();
  const user = await userService.create({ name, email: email.toLowerCase(), password, theme });
  console.log(`Created user ${user.email} (id ${user.id})`);
} catch (err) {
  console.error(err.code === 11000 ? "A user with that email already exists." : err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
