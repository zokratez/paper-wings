type ReactNativeUrl = URL & {
  _searchParamsInstance?: unknown;
  _url?: string;
};

const protocolDescriptor = Object.getOwnPropertyDescriptor(URL.prototype, "protocol");

if (protocolDescriptor?.get && !protocolDescriptor.set) {
  Object.defineProperty(URL.prototype, "protocol", {
    configurable: protocolDescriptor.configurable,
    enumerable: protocolDescriptor.enumerable,
    get: protocolDescriptor.get,
    set(this: ReactNativeUrl, protocol: string) {
      if (typeof this._url !== "string") {
        throw new TypeError("URL protocol cannot be set on this runtime");
      }

      const nextProtocol = protocol.endsWith(":") ? protocol : `${protocol}:`;

      this._url = this._url.replace(/^[a-zA-Z][a-zA-Z\d+\-.]*:/, nextProtocol);
      this._searchParamsInstance = null;
    },
  });
}
