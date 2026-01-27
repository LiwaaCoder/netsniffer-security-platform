/**
 * NetSniffer - Production Grade Packet Sniffer
 * 
 * Captures real network traffic using libpcap.
 * Parses Ethernet, IPv4, TCP/UDP headers.
 * Sends metadata to Node.js Backend via HTTP POST.
 * 
 * Compiling:
 *   clang++ -std=c++17 main.cpp -o sniffer -lpcap
 * 
 * Usage:
 *   sudo ./sniffer [interface_name]
 */

#include <pcap.h>
#include <iostream>
#include <string>
#include <vector>
#include <sstream>
#include <iomanip>
#include <cstring>
#include <ctime>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <unistd.h>
#include <netinet/ip.h>
#include <netinet/tcp.h>
#include <netinet/udp.h>
#include <net/ethernet.h>

// Configuration
const std::string BACKEND_HOST = "127.0.0.1";
const int BACKEND_PORT = 4000;
const std::string API_PATH = "/api/threat";

// ============================================================================
// Network Utils
// ============================================================================

// Simple HTTP POST using raw sockets to avoid heavy dependencies
void send_to_backend(const std::string& json_payload) {
    int sock = socket(AF_INET, SOCK_STREAM, 0);
    if (sock < 0) return;

    struct sockaddr_in server_addr;
    server_addr.sin_family = AF_INET;
    server_addr.sin_port = htons(BACKEND_PORT);
    inet_pton(AF_INET, BACKEND_HOST.c_str(), &server_addr.sin_addr);

    // Set timeout to avoid blocking sniffing for too long
    struct timeval timeout;
    timeout.tv_sec = 0; 
    timeout.tv_usec = 100000; // 100ms
    setsockopt(sock, SOL_SOCKET, SO_RCVTIMEO, &timeout, sizeof(timeout));
    setsockopt(sock, SOL_SOCKET, SO_SNDTIMEO, &timeout, sizeof(timeout));

    if (connect(sock, (struct sockaddr*)&server_addr, sizeof(server_addr)) < 0) {
        close(sock);
        return;
    }

    std::stringstream request;
    request << "POST " << API_PATH << " HTTP/1.1\r\n";
    request << "Host: " << BACKEND_HOST << ":" << BACKEND_PORT << "\r\n";
    request << "Content-Type: application/json\r\n";
    request << "Content-Length: " << json_payload.length() << "\r\n";
    request << "Connection: close\r\n\r\n";
    request << json_payload;

    std::string req_str = request.str();
    send(sock, req_str.c_str(), req_str.length(), 0);
    
    // We don't care about the response for performance reasons
    close(sock);
}

std::string bytes_to_hex(const u_char* bytes, int length, int max_len = 64) {
    std::stringstream ss;
    int len = (length > max_len) ? max_len : length;
    for(int i=0; i<len; ++i) {
        ss << std::hex << std::setw(2) << std::setfill('0') << (int)bytes[i];
    }
    return ss.str();
}

// ============================================================================
// Protocol Parsing
// ============================================================================

void packet_handler(u_char *user, const struct pcap_pkthdr *pkthdr, const u_char *packet) {
    // 1. Parse Ethernet Header
    struct ether_header *eth_header = (struct ether_header *)packet;
    
    // Only capture IP packets
    if (ntohs(eth_header->ether_type) != ETHERTYPE_IP) {
        return;
    }

    // 2. Parse IP Header
    // Ethernet header is 14 bytes
    const u_char *ip_packet = packet + sizeof(struct ether_header);
    struct ip *ip_header = (struct ip *)ip_packet;
    
    char src_ip[INET_ADDRSTRLEN];
    char dst_ip[INET_ADDRSTRLEN];
    inet_ntop(AF_INET, &(ip_header->ip_src), src_ip, INET_ADDRSTRLEN);
    inet_ntop(AF_INET, &(ip_header->ip_dst), dst_ip, INET_ADDRSTRLEN);

    std::string protocol = "Unknown";
    int src_port = 0;
    int dst_port = 0;
    std::string threat_description = "Normal Traffic";
    std::string severity = "Info";
    std::string threat_type = "normal";

    int ip_header_len = ip_header->ip_hl * 4;

    // 3. Parse Transport Layer (TCP/UDP/ICMP)
    if (ip_header->ip_p == IPPROTO_TCP) {
        protocol = "TCP";
        const u_char *tcp_packet = ip_packet + ip_header_len;
        struct tcphdr *tcp = (struct tcphdr *)tcp_packet;
        src_port = ntohs(tcp->th_sport);
        dst_port = ntohs(tcp->th_dport);

        // Simple Heuristics for "Threats"
        if (ntohs(tcp->th_flags) & TH_SYN) {
            // High volume of SYNs might be a flood (logic would need state, here we just flag it)
            // threat_description = "SYN Packet (Potential Scan)";
        }
        
        // Flag common attack ports
        if (dst_port == 23) { // Telnet
            severity = "High";
            threat_type = "brute_force";
            threat_description = "Telnet Connection Attempt (Insecure)";
        } else if (dst_port == 445) { // SMB
            severity = "Critical";
            threat_type = "malware_sig";
            threat_description = "SMB Access Attempt (Potential WannaCry/EternalBlue)";
        } else if (dst_port == 22) { // SSH
            // severity = "Medium";
            // threat_description = "SSH Connection";
        }

    } else if (ip_header->ip_p == IPPROTO_UDP) {
        protocol = "UDP";
        const u_char *udp_packet = ip_packet + ip_header_len;
        struct udphdr *udp = (struct udphdr *)udp_packet;
        src_port = ntohs(udp->uh_sport);
        dst_port = ntohs(udp->uh_dport);
    } else if (ip_header->ip_p == IPPROTO_ICMP) {
        protocol = "ICMP";
        threat_description = "Ping Request/Reply";
    }

    // 4. Construct JSON Payload
    // Using manual string concatenation to avoid external JSON lib dependency for this demo
    std::stringstream json;
    json << "{";
    json << "\"timestamp\": \"" << std::time(nullptr) << "\",";
    json << "\"srcIp\": \"" << src_ip << "\",";
    json << "\"dstIp\": \"" << dst_ip << "\",";
    json << "\"srcPort\": " << src_port << ",";
    json << "\"dstPort\": " << dst_port << ",";
    json << "\"protocol\": \"" << protocol << "\",";
    json << "\"threatType\": \"" << threat_type << "\",";
    json << "\"severity\": \"" << severity << "\",";
    json << "\"description\": \"" << threat_description << "\",";
    json << "\"hexDump\": \"" << bytes_to_hex(packet, pkthdr->caplen) << "\"";
    json << "}";

    // 5. Send to Node.js Backend
    send_to_backend(json.str());
    
    // Log to console
    std::cout << "[Captured] " << protocol << " " << src_ip << " -> " << dst_ip << " Port: " << dst_port << std::endl;
}

// ============================================================================
// Main Driver
// ============================================================================

int main(int argc, char *argv[]) {
    char errbuf[PCAP_ERRBUF_SIZE];
    pcap_t *handle;
    std::string dev;

    std::cout << "========================================" << std::endl;
    std::cout << "   NetSniffer C++ Capture Engine" << std::endl;
    std::cout << "========================================" << std::endl;

    // 1. Find Device (if not provided)
    if (argc > 1) {
        dev = argv[1];
    } else {
        pcap_if_t *alldevs;
        if (pcap_findalldevs(&alldevs, errbuf) == -1) {
            std::cerr << "Error finding devices: " << errbuf << std::endl;
            return 1;
        }
        // Use first non-loopback device preferably, or just the first one
        if (alldevs == nullptr) {
            std::cerr << "No devices found. Run with sudo?" << std::endl;
            return 1;
        }
        
        dev = alldevs->name;
        // Try to find en0 or eth0 (wi-fi/ethernet)
        for(pcap_if_t *d = alldevs; d != NULL; d = d->next) {
            std::string name(d->name);
            if (name == "en0" || name == "eth0" || name == "wlan0") {
                dev = name;
                break;
            }
        }
        pcap_freealldevs(alldevs);
    }

    std::cout << "[*] Sniffing on device: " << dev << std::endl;

    // 2. Open Device
    // snaplen = 65535, promisc = 1, to_ms = 1000
    handle = pcap_open_live(dev.c_str(), 65535, 1, 1000, errbuf);
    if (handle == NULL) {
        std::cerr << "Couldn't open device " << dev << ": " << errbuf << std::endl;
        std::cerr << "Make sure you are running with sudo!" << std::endl;
        return 2;
    }

    // 3. Start Loop
    std::cout << "[*] Starting capture..." << std::endl;
    std::cout << "[*] Relaying packets to " << BACKEND_HOST << ":" << BACKEND_PORT << std::endl;
    
    pcap_loop(handle, -1, packet_handler, NULL);

    pcap_close(handle);
    return 0;
}
