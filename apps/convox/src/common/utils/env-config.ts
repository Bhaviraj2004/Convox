import dotenv from "dotenv";
import { cleanEnv, host, num, port, str, testOnly } from "envalid";

dotenv.config();

export const env = cleanEnv(process.env, {
	NODE_ENV: str({
		devDefault: testOnly("test"),
		choices: ["development", "production", "test"],
	}),
	CONVOX_HOST: host({ devDefault: testOnly("localhost") }),
	CONVOX_PORT: port({ devDefault: testOnly(3000) }),
	CONVOX_CORS_ORIGIN: str({ devDefault: testOnly("http://localhost:3000") }),
	CONVOX_COMMON_RATE_LIMIT_MAX_REQUESTS: num({ devDefault: testOnly(100) }),
	CONVOX_COMMON_RATE_LIMIT_WINDOW_MS: num({
		default: 60_000,
		devDefault: testOnly(60_000),
	}),

	CONVOX_CRM_REDIRECT_HEALTH_CHECK: str({
		devDefault: testOnly("http://localhost:3000/crm/admin-panel/channels"),
	}),

	API_GATEWAY: str({ devDefault: testOnly("http://localhost:8080/") }),

	CONVOX_STRAPI_API_TOKEN: str({ devDefault: testOnly("") }),

	CONVOX_REDIS_PORT: port({ devDefault: testOnly(6379) }),
	CONVOX_REDIS_HOST: host({ devDefault: testOnly("localhost") }),

	CONVOX_OPENAI_API_KEY: str({ devDefault: testOnly("") }),
	CONVOX_ANTHROPIC_KEY: str({ devDefault: testOnly("") }),

	// used for email smtp connection
	CONVOX_SMTP_HOST: str({ devDefault: testOnly("") }),
	CONVOX_SMTP_PORT: port({ default: 18000, devDefault: testOnly(18000) }),
	CONVOX_SMTP_USER: str({ devDefault: testOnly("") }),
	CONVOX_SMTP_PASS: str({ devDefault: testOnly("") }),
	CUSTOMER_DOMAIN: str({ devDefault: testOnly("") }),
	RABBITMQ_URL: str({
		devDefault: testOnly("amqp://guest:guest@localhost:5672"),
	}),
	STRAPI_URL: str({ devDefault: testOnly("http://localhost:1337/api") }),
	CONVOX_CUSTOMER_IDENTITY: str({ devDefault: testOnly("") }),
});

// Construct the Authorization header correctly
export const AUTH_HEADER = {
	Authorization: `Bearer ${env.CONVOX_STRAPI_API_TOKEN}`,
};

export const CALLBACK_URL_LINKEDIN =
	env.NODE_ENV === "development"
		? `http://${env.CONVOX_HOST}:${env.CONVOX_PORT}/send-to-channels/callback/linkedin`
		: `https://${env.CONVOX_HOST}.${env.CUSTOMER_DOMAIN}/send-to-channels/callback/linkedin`;

export const CALLBACK_URL_TWITTER =
	env.NODE_ENV === "development"
		? `http://${env.CONVOX_HOST}:${env.CONVOX_PORT}/send-to-channels/callback/twitter`
		: `https://${env.CONVOX_HOST}.${env.CUSTOMER_DOMAIN}/send-to-channels/callback/twitter`;

export const CALLBACK_URL_UNIPILE =
	env.NODE_ENV === "development"
		? `http://${env.CONVOX_HOST}:${env.CONVOX_PORT}/send-to-channels/callback/unipile`
		: `https://${env.CONVOX_HOST}.${env.CUSTOMER_DOMAIN}/send-to-channels/callback/unipile`;

export const TELEGRAM_API_BASE = "https://api.telegram.org";
