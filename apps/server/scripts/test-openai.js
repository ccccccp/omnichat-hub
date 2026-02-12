"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_url_1 = require("node:url");
var dotenv_1 = require("dotenv");
var currentDir = (0, node_path_1.dirname)((0, node_url_1.fileURLToPath)(import.meta.url));
var envCandidates = [
    (0, node_path_1.resolve)(process.cwd(), ".env"),
    (0, node_path_1.resolve)(currentDir, "../.env"),
    (0, node_path_1.resolve)(currentDir, "../../../.env")
];
for (var _i = 0, envCandidates_1 = envCandidates; _i < envCandidates_1.length; _i++) {
    var envPath = envCandidates_1[_i];
    if ((0, node_fs_1.existsSync)(envPath)) {
        dotenv_1.default.config({ path: envPath, override: false });
    }
}
function maskKey(key) {
    if (key.length <= 10)
        return "***";
    return "".concat(key.slice(0, 6), "...").concat(key.slice(-4));
}
function withTimeout(ms) {
    var controller = new AbortController();
    var timer = setTimeout(function () { return controller.abort(); }, ms);
    return { controller: controller, clear: function () { return clearTimeout(timer); } };
}
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var apiKey, baseUrl, _a, controller, clear, resp, text, brief, error_1;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    apiKey = process.env.OPENAI_API_KEY || "";
                    baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com").replace(/\/$/, "");
                    console.log("[OpenAI Test] Base URL:", baseUrl);
                    console.log("[OpenAI Test] API Key:", apiKey ? maskKey(apiKey) : "(missing)");
                    if (!apiKey) {
                        console.error("[OpenAI Test] OPENAI_API_KEY 未配置，无法测试。");
                        process.exit(1);
                    }
                    _a = withTimeout(15000), controller = _a.controller, clear = _a.clear;
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 4, 5, 6]);
                    return [4 /*yield*/, fetch("".concat(baseUrl, "/v1/models"), {
                            method: "GET",
                            headers: {
                                Authorization: "Bearer ".concat(apiKey),
                                "Content-Type": "application/json"
                            },
                            signal: controller.signal
                        })];
                case 2:
                    resp = _b.sent();
                    return [4 /*yield*/, resp.text()];
                case 3:
                    text = _b.sent();
                    brief = text.length > 800 ? "".concat(text.slice(0, 800), "...") : text;
                    console.log("[OpenAI Test] HTTP Status:", resp.status, resp.statusText);
                    if (resp.ok) {
                        console.log("[OpenAI Test] 连接成功，接口可达。");
                        console.log("[OpenAI Test] 响应片段:\n", brief);
                        process.exit(0);
                    }
                    console.error("[OpenAI Test] 请求到达但返回非 2xx。\n", brief);
                    process.exit(2);
                    return [3 /*break*/, 6];
                case 4:
                    error_1 = _b.sent();
                    if (error_1 instanceof Error) {
                        console.error("[OpenAI Test] 请求失败:", error_1.message);
                    }
                    else {
                        console.error("[OpenAI Test] 请求失败:", String(error_1));
                    }
                    process.exit(3);
                    return [3 /*break*/, 6];
                case 5:
                    clear();
                    return [7 /*endfinally*/];
                case 6: return [2 /*return*/];
            }
        });
    });
}
void main();
