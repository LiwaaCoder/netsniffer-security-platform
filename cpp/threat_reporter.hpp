/**
 * Lightweight Threat Reporter for C++ Network Sniffer
 * Uses cpp-httplib (header-only) for non-blocking HTTP POST
 * 
 * Integration:
 *   1. Download httplib.h from: https://github.com/yhirose/cpp-httplib
 *   2. Include this header in your sniffer code
 *   3. Call ThreatReporter::init() once at startup
 *   4. Call ThreatReporter::report(...) when a critical packet is detected
 * 
 * The reporter uses a background thread with a lock-free queue to avoid
 * blocking your packet capture loop.
 */

#ifndef THREAT_REPORTER_HPP
#define THREAT_REPORTER_HPP

#include <string>
#include <thread>
#include <atomic>
#include <queue>
#include <mutex>
#include <condition_variable>
#include <sstream>
#include <iomanip>
#include <chrono>
#include <ctime>

// cpp-httplib - download from https://github.com/yhirose/cpp-httplib
#define CPPHTTPLIB_OPENSSL_SUPPORT 0
#include "httplib.h"

namespace ThreatReporter {

// ============================================================================
// Threat Event Structure
// ============================================================================
struct ThreatEvent {
    std::string id;
    std::string type;       // "Port Scan", "DDoS", "Malware", etc.
    std::string severity;   // "Critical", "Warning", "Info"
    std::string srcIp;
    std::string dstIp;
    int srcPort;
    int dstPort;
    std::string protocol;
    std::string description;
    std::string timestamp;
    std::string hexDump;    // First N bytes as hex string
};

// ============================================================================
// Internal: Thread-safe Queue
// ============================================================================
namespace internal {
    inline std::queue<ThreatEvent> eventQueue;
    inline std::mutex queueMutex;
    inline std::condition_variable queueCv;
    inline std::atomic<bool> running{false};
    inline std::thread workerThread;
    inline std::string serverHost = "127.0.0.1";
    inline int serverPort = 4000;

    inline std::string getCurrentTimestamp() {
        auto now = std::chrono::system_clock::now();
        auto time = std::chrono::system_clock::to_time_t(now);
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(
            now.time_since_epoch()) % 1000;
        
        std::tm tm;
        localtime_r(&time, &tm);
        
        std::ostringstream oss;
        oss << std::put_time(&tm, "%Y-%m-%dT%H:%M:%S")
            << '.' << std::setfill('0') << std::setw(3) << ms.count() << "Z";
        return oss.str();
    }

    inline std::string generateId() {
        static std::atomic<uint64_t> counter{0};
        auto now = std::chrono::steady_clock::now().time_since_epoch().count();
        return "evt_" + std::to_string(now) + "_" + std::to_string(counter++);
    }

    inline std::string toJson(const ThreatEvent& evt) {
        std::ostringstream json;
        json << "{"
             << "\"id\":\"" << evt.id << "\","
             << "\"type\":\"" << evt.type << "\","
             << "\"severity\":\"" << evt.severity << "\","
             << "\"srcIp\":\"" << evt.srcIp << "\","
             << "\"dstIp\":\"" << evt.dstIp << "\","
             << "\"srcPort\":" << evt.srcPort << ","
             << "\"dstPort\":" << evt.dstPort << ","
             << "\"protocol\":\"" << evt.protocol << "\","
             << "\"description\":\"" << evt.description << "\","
             << "\"timestamp\":\"" << evt.timestamp << "\","
             << "\"hexDump\":\"" << evt.hexDump << "\""
             << "}";
        return json.str();
    }

    inline void workerLoop() {
        httplib::Client client(serverHost, serverPort);
        client.set_connection_timeout(1);  // 1 second timeout
        client.set_read_timeout(1);
        
        while (running.load()) {
            ThreatEvent evt;
            {
                std::unique_lock<std::mutex> lock(queueMutex);
                queueCv.wait_for(lock, std::chrono::milliseconds(100), [] {
                    return !eventQueue.empty() || !running.load();
                });
                
                if (!running.load() && eventQueue.empty()) break;
                if (eventQueue.empty()) continue;
                
                evt = std::move(eventQueue.front());
                eventQueue.pop();
            }
            
            // Send HTTP POST (non-blocking to capture thread)
            std::string json = toJson(evt);
            auto res = client.Post("/api/threat", json, "application/json");
            
            // Log errors but don't retry (fire-and-forget for performance)
            if (!res || res->status != 200) {
                // Optionally log: fprintf(stderr, "Failed to report threat\n");
            }
        }
    }
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Initialize the reporter. Call once at program start.
 * @param host Backend server host (default: 127.0.0.1)
 * @param port Backend server port (default: 4000)
 */
inline void init(const std::string& host = "127.0.0.1", int port = 4000) {
    internal::serverHost = host;
    internal::serverPort = port;
    internal::running.store(true);
    internal::workerThread = std::thread(internal::workerLoop);
}

/**
 * Shutdown the reporter. Call before program exit.
 */
inline void shutdown() {
    internal::running.store(false);
    internal::queueCv.notify_all();
    if (internal::workerThread.joinable()) {
        internal::workerThread.join();
    }
}

/**
 * Report a threat event (non-blocking).
 * This queues the event and returns immediately so it won't slow down packet capture.
 */
inline void report(
    const std::string& type,
    const std::string& severity,
    const std::string& srcIp,
    const std::string& dstIp,
    int srcPort,
    int dstPort,
    const std::string& protocol,
    const std::string& description,
    const uint8_t* packetData = nullptr,
    size_t packetLen = 0,
    size_t hexDumpBytes = 64
) {
    ThreatEvent evt;
    evt.id = internal::generateId();
    evt.type = type;
    evt.severity = severity;
    evt.srcIp = srcIp;
    evt.dstIp = dstIp;
    evt.srcPort = srcPort;
    evt.dstPort = dstPort;
    evt.protocol = protocol;
    evt.description = description;
    evt.timestamp = internal::getCurrentTimestamp();
    
    // Convert packet bytes to hex string
    if (packetData && packetLen > 0) {
        std::ostringstream hex;
        size_t len = std::min(packetLen, hexDumpBytes);
        for (size_t i = 0; i < len; ++i) {
            hex << std::hex << std::setfill('0') << std::setw(2) 
                << static_cast<int>(packetData[i]);
            if (i < len - 1) hex << " ";
        }
        evt.hexDump = hex.str();
    }
    
    // Queue the event (fast, lock-based)
    {
        std::lock_guard<std::mutex> lock(internal::queueMutex);
        internal::eventQueue.push(std::move(evt));
    }
    internal::queueCv.notify_one();
}

/**
 * Quick report for common threat types
 */
inline void reportPortScan(const std::string& srcIp, const std::string& dstIp, int dstPort) {
    report("Port Scan", "Warning", srcIp, dstIp, 0, dstPort, "TCP",
           "Sequential port scanning detected from " + srcIp);
}

inline void reportDDoS(const std::string& srcIp, const std::string& dstIp, int pps) {
    report("DDoS Attack", "Critical", srcIp, dstIp, 0, 0, "UDP",
           "High packet rate: " + std::to_string(pps) + " pps from " + srcIp);
}

inline void reportMalware(const std::string& srcIp, const std::string& dstIp, 
                          int srcPort, int dstPort, const std::string& signature,
                          const uint8_t* data, size_t len) {
    report("Malware Signature", "Critical", srcIp, dstIp, srcPort, dstPort, "TCP",
           "Matched signature: " + signature, data, len);
}

} // namespace ThreatReporter

#endif // THREAT_REPORTER_HPP

/* ==========================================================================
 * USAGE EXAMPLE in your sniffer:
 * ==========================================================================
 * 
 * #include "threat_reporter.hpp"
 * 
 * int main() {
 *     ThreatReporter::init("127.0.0.1", 4000);
 *     
 *     // Your packet capture loop
 *     while (capturing) {
 *         struct sockaddr_ll saddr;
 *         socklen_t saddr_len = sizeof(saddr);
 *         int len = recvfrom(sock, buffer, sizeof(buffer), 0, 
 *                            (struct sockaddr*)&saddr, &saddr_len);
 *         
 *         // Parse packet...
 *         
 *         // If threat detected:
 *         if (is_port_scan) {
 *             ThreatReporter::reportPortScan(src_ip, dst_ip, dst_port);
 *         }
 *         
 *         if (is_ddos) {
 *             ThreatReporter::reportDDoS(src_ip, dst_ip, packets_per_second);
 *         }
 *         
 *         if (matched_malware_sig) {
 *             ThreatReporter::reportMalware(src_ip, dst_ip, src_port, dst_port,
 *                                           "EICAR-Test", buffer, len);
 *         }
 *     }
 *     
 *     ThreatReporter::shutdown();
 *     return 0;
 * }
 */
