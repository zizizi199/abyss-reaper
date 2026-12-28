// Gắn mã phiên bản vào đường dẫn tệp tĩnh (xem banTep trong vite.config.js): tệp nào đổi nội dung thì trình duyệt tải lại, tệp không đổi thì dùng tiếp bản đã lưu.
const BAN = typeof __BAN__ === 'undefined' ? {} : __BAN__;
export const banTep = (f) => (BAN[f] ? `${f}?v=${BAN[f]}` : f);
