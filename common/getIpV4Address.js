const os = require("os");
module.exports.getIpAddress = (req) => {
  // const interfaces = os.networkInterfaces();
  // let ipv4Address;

  // // Iterate over network interfaces
  // Object.keys(interfaces).forEach((interfaceName) => {
  //   interfaces[interfaceName].forEach((interfaceInfo) => {
  //     // Filter IPv4 addresses
  //     if (interfaceInfo.family === "IPv4" && !interfaceInfo.internal) {
  //       ipv4Address = interfaceInfo.address;
  //     }
  //   });
  // });

  let ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
  if (ip?.startsWith("::ffff:")) {
    ip = ip.split(":").pop();
  }
  return ip;
};
