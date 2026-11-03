import { z } from "zod";
import { deliverableEmailSchema } from "./emailValidation";

export const forgotPasswordSchema = z.object({
  email: deliverableEmailSchema,
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
