export namespace download {
	
	export class Task {
	    id: string;
	    rom_id: number;
	    rom_name: string;
	    file_name: string;
	    server_id: string;
	    platform_id: number;
	    total_bytes: number;
	    done_bytes: number;
	    status: string;
	    error?: string;
	    dest_dir: string;
	
	    static createFrom(source: any = {}) {
	        return new Task(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.rom_id = source["rom_id"];
	        this.rom_name = source["rom_name"];
	        this.file_name = source["file_name"];
	        this.server_id = source["server_id"];
	        this.platform_id = source["platform_id"];
	        this.total_bytes = source["total_bytes"];
	        this.done_bytes = source["done_bytes"];
	        this.status = source["status"];
	        this.error = source["error"];
	        this.dest_dir = source["dest_dir"];
	    }
	}

}

export namespace main {
	
	export class PlatformInfo {
	    id: number;
	    name: string;
	    slug: string;
	    rom_count: number;
	
	    static createFrom(source: any = {}) {
	        return new PlatformInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.slug = source["slug"];
	        this.rom_count = source["rom_count"];
	    }
	}
	export class RomDetailInfo {
	    id: number;
	    name: string;
	    file_name: string;
	    size_bytes: number;
	    summary: string;
	    cover_url: string;
	    regions: string[];
	    languages: string[];
	    tags: string[];
	
	    static createFrom(source: any = {}) {
	        return new RomDetailInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.file_name = source["file_name"];
	        this.size_bytes = source["size_bytes"];
	        this.summary = source["summary"];
	        this.cover_url = source["cover_url"];
	        this.regions = source["regions"];
	        this.languages = source["languages"];
	        this.tags = source["tags"];
	    }
	}
	export class RomInfo {
	    id: number;
	    name: string;
	    file_name: string;
	    size_bytes: number;
	    summary: string;
	    cover_path: string;
	
	    static createFrom(source: any = {}) {
	        return new RomInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.file_name = source["file_name"];
	        this.size_bytes = source["size_bytes"];
	        this.summary = source["summary"];
	        this.cover_path = source["cover_path"];
	    }
	}
	export class RomPage {
	    items: RomInfo[];
	    total: number;
	    limit: number;
	    offset: number;
	
	    static createFrom(source: any = {}) {
	        return new RomPage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.items = this.convertValues(source["items"], RomInfo);
	        this.total = source["total"];
	        this.limit = source["limit"];
	        this.offset = source["offset"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ServerInfo {
	    id: string;
	    name: string;
	    url: string;
	    username: string;
	
	    static createFrom(source: any = {}) {
	        return new ServerInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.url = source["url"];
	        this.username = source["username"];
	    }
	}

}

