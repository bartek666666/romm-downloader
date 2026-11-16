package romm

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"strings"
	"time"
)

type Client struct {
	server     Server
	httpClient *http.Client
}

func NewClient(server Server) *Client {
	jar, _ := cookiejar.New(nil)
	return &Client{
		server: server,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
			Jar:    jar,
		},
	}
}

func (c *Client) BaseURL() string {
	u := strings.TrimRight(c.server.URL, "/")
	if !strings.HasPrefix(u, "http://") && !strings.HasPrefix(u, "https://") {
		u = "http://" + u
	}
	return u
}

func (c *Client) csrfToken() string {
	u, _ := url.Parse(c.BaseURL())
	for _, cookie := range c.httpClient.Jar.Cookies(u) {
		if cookie.Name == "romm_csrftoken" {
			return cookie.Value
		}
	}
	return ""
}

func (c *Client) ensureCSRF() {
	if c.csrfToken() != "" {
		return
	}
	resp, err := c.httpClient.Get(c.BaseURL() + "/api/heartbeat")
	if err == nil {
		resp.Body.Close()
	}
}

func (c *Client) doRequest(method, path string) (*http.Response, error) {
	req, err := http.NewRequest(method, c.BaseURL()+path, nil)
	if err != nil {
		return nil, err
	}
	req.SetBasicAuth(c.server.Username, c.server.Password)
	if method == "POST" || method == "PUT" || method == "DELETE" {
		c.ensureCSRF()
		if tok := c.csrfToken(); tok != "" {
			req.Header.Set("x-csrftoken", tok)
		}
	}
	return c.httpClient.Do(req)
}

func (c *Client) Login() error {
	resp, err := c.doRequest("POST", "/api/login")
	if err != nil {
		return fmt.Errorf("login request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("login failed (%d): %s", resp.StatusCode, string(body))
	}
	return nil
}

func (c *Client) GetPlatforms() ([]Platform, error) {
	resp, err := c.doRequest("GET", "/api/platforms")
	if err != nil {
		return nil, fmt.Errorf("get platforms: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("get platforms (%d): %s", resp.StatusCode, string(body))
	}

	var platforms []Platform
	if err := json.NewDecoder(resp.Body).Decode(&platforms); err != nil {
		return nil, fmt.Errorf("decode platforms: %w", err)
	}
	return platforms, nil
}

func (c *Client) GetRoms(platformID int, limit int, offset int, search string) (*PaginatedRoms, error) {
	path := fmt.Sprintf("/api/roms?platform_ids=%d&order_by=name&order_dir=asc&limit=%d&offset=%d", platformID, limit, offset)
	if search != "" {
		path += "&search_term=" + url.QueryEscape(search)
	}
	resp, err := c.doRequest("GET", path)
	if err != nil {
		return nil, fmt.Errorf("get roms: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("get roms (%d): %s", resp.StatusCode, string(body))
	}

	var page PaginatedRoms
	if err := json.NewDecoder(resp.Body).Decode(&page); err != nil {
		return nil, fmt.Errorf("decode roms: %w", err)
	}
	return &page, nil
}

func (c *Client) FetchCover(coverPath string) ([]byte, string, error) {
	if coverPath != "" && coverPath[0] != '/' {
		coverPath = "/" + coverPath
	}
	coverPath = strings.ReplaceAll(coverPath, " ", "%20")
	resp, err := c.doRequest("GET", coverPath)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("cover fetch (%d)", resp.StatusCode)
	}
	ct := resp.Header.Get("Content-Type")
	if ct == "" {
		ct = "image/jpeg"
	}
	data, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, "", err
	}
	return data, ct, nil
}

func (c *Client) GetRomDetail(romID int) (*RomDetail, error) {
	path := fmt.Sprintf("/api/roms/%d", romID)
	resp, err := c.doRequest("GET", path)
	if err != nil {
		return nil, fmt.Errorf("get rom detail: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("get rom detail (%d): %s", resp.StatusCode, string(body))
	}

	var detail RomDetail
	if err := json.NewDecoder(resp.Body).Decode(&detail); err != nil {
		return nil, fmt.Errorf("decode rom detail: %w", err)
	}
	return &detail, nil
}

func (c *Client) DownloadURL(romID int, fileName string) string {
	return fmt.Sprintf("%s/api/roms/%d/content/%s", c.BaseURL(), romID, url.PathEscape(fileName))
}

func (c *Client) NewDownloadRequest(romID int, fileName string, offset int64) (*http.Request, error) {
	dlURL := c.DownloadURL(romID, fileName)
	req, err := http.NewRequest("GET", dlURL, nil)
	if err != nil {
		return nil, err
	}
	req.SetBasicAuth(c.server.Username, c.server.Password)
	if offset > 0 {
		req.Header.Set("Range", fmt.Sprintf("bytes=%d-", offset))
	}
	return req, nil
}
