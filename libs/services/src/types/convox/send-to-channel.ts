import type { DocumentId } from "../common/base-type";
import type { UnipileIdentity } from "../unipie-identity";
import type { convoxSendType } from "./convox-send-types";

export interface sendToChannelsData {
	composition_id: DocumentId;
	channels: string[];
	to?: DocumentId | DocumentId[] | string | string[];
	type?: convoxSendType;
	from?: string;
	searchMask?: Record<string, any>;
	subject?: string;
	account?: UnipileIdentity;
	throttle?: number;
	interval?: number;
	contacts?: string;
	title?: string;
	ignoreSubscription?: boolean;
	// user_id: number // will be used when tokens will be used not from env but from settings
}
